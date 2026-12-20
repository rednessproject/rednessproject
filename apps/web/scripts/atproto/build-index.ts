// Builds atproto/index/backlinks/<collection>.json: for every record, the
// records that point at it, through a field or an in-text mention. This is
// what an AppView derives by indexing the repo; links in records only point
// one way, so this index is how a page shows "mentioned in" and reverse
// relations. It also updates the record counts in atproto/README.md.
//
// Run from apps/web:  yarn atproto:index
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ATPROTO,
  INDEX,
  parseUri,
  readRecords,
  type StoredRecord,
  walk,
  writeIndex,
} from "./repo.ts";

export type Backlink = {
  /** The record that holds the link. */
  uri: string;
  /** Where in that record, e.g. proponents[0].person or summary.facets[3]. */
  path: string;
  /** True when the link is an in-text mention (a facet). */
  mention?: true;
};

export function buildIndex(records: StoredRecord[]) {
  const byCollection = new Map<string, Map<string, Backlink[]>>();
  for (const r of records)
    walk(r.value, (v, path) => {
      if (typeof v !== "string" || !v.startsWith("at://")) return;
      const target = parseUri(v);
      if (!target || v === r.uri) return;
      const facet = path.match(/^(.*\.facets\[\d+\])\.features\[\d+\]\.uri$/);
      const links =
        byCollection.get(target.collection) ?? new Map<string, Backlink[]>();
      byCollection.set(target.collection, links);
      const list = links.get(target.rkey) ?? [];
      links.set(target.rkey, list);
      list.push(
        facet
          ? { uri: r.uri, path: facet[1], mention: true }
          : { uri: r.uri, path },
      );
    });

  writeReadmeCounts(records);
  rmSync(join(INDEX, "backlinks"), { recursive: true, force: true });
  for (const [collection, links] of byCollection) {
    const sorted = Object.fromEntries(
      [...links.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([rkey, list]) => [
          rkey,
          list.sort(
            (a, b) =>
              a.uri.localeCompare(b.uri) ||
              a.path.localeCompare(b.path, "en", { numeric: true }),
          ),
        ]),
    );
    writeIndex(`backlinks/${collection}.json`, sorted);
  }
}

const README = join(ATPROTO, "README.md");
const TABLE = /(<!-- counts:start -->\n\n)([\s\S]*?)(\n\n<!-- counts:end -->)/;

/**
 * Rewrites the Records column of the collections table in atproto/README.md,
 * between the counts:start and counts:end markers. Columns are padded the way
 * oxfmt pads them, so `yarn fmt` leaves the result alone.
 */
function writeReadmeCounts(records: StoredRecord[]) {
  const counts = new Map<string, number>();
  for (const r of records)
    counts.set(r.collection, (counts.get(r.collection) ?? 0) + 1);

  const readme = readFileSync(README, "utf8");
  const match = readme.match(TABLE);
  if (!match) throw new Error(`${README}: no counts:start/counts:end table`);
  const split = (line: string) =>
    line
      .slice(1, -1)
      .split("|")
      .map((c) => c.trim());
  const [header, , ...rows] = match[2]!.split("\n").map(split);
  const recordsCol = header!.indexOf("Records");
  for (const row of rows) {
    const collection = row[0]!.replace(/`/g, "");
    row[recordsCol] = (counts.get(collection) ?? 0).toLocaleString("en");
  }
  const table = [header!, ...rows];
  const widths = header!.map((_, i) =>
    Math.max(3, ...table.map((row) => row[i]!.length)),
  );
  const line = (cells: string[]) =>
    `| ${cells.map((c, i) => c.padEnd(widths[i]!)).join(" | ")} |`;
  const text = [
    line(header!),
    line(widths.map((w) => "-".repeat(w))),
    ...rows.map(line),
  ].join("\n");
  writeFileSync(README, readme.replace(TABLE, `$1${text}$3`));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildIndex(readRecords());
  console.log("index rebuilt");
}
