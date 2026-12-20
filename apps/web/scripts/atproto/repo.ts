// Shared paths, identifiers and file access for the ATProto record store.
//
// atproto/lexicons/   Lexicon schemas, edited by hand.
// atproto/records/    One folder per collection, one <rkey>.json per record.
//                     Each file holds the record value, as written to a PDS.
// atproto/blobs/      Blob files, named <cid>.<ext>.
// atproto/index/      Derived files, rebuilt from the records.
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { NS, REPO_DID } from "../../src/data/ids.ts";

const here = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(here, "../../../..");
export const ATPROTO = resolve(REPO_ROOT, "atproto");
export const LEXICONS = resolve(ATPROTO, "lexicons");
export const RECORDS = resolve(ATPROTO, "records");
export const BLOBS = resolve(ATPROTO, "blobs");
export const INDEX = resolve(ATPROTO, "index");

/** The curator repo's DID and the lexicon namespace, shared with the app. */
export { NS, REPO_DID };

export const COLLECTIONS = {
  person: `${NS}.person`,
  organization: `${NS}.organization`,
  project: `${NS}.project`,
  membership: `${NS}.membership`,
  theory: `${NS}.theory`,
  theoryCategory: `${NS}.theoryCategory`,
  argument: `${NS}.argument`,
  question: `${NS}.question`,
  operation: `${NS}.operation`,
  prediction: `${NS}.prediction`,
  paper: `${NS}.paper`,
} as const;
export type CollectionName = keyof typeof COLLECTIONS;

export const FACET = `${NS}.richtext.facet`;

export const atUri = (collection: CollectionName, rkey: string) =>
  `at://${REPO_DID}/${COLLECTIONS[collection]}/${rkey}`;

export function parseUri(
  uri: string,
): { collection: string; rkey: string } | null {
  const m = uri.match(/^at:\/\/([^/]+)\/([^/]+)\/([^/]+)$/);
  return m && m[1] === REPO_DID ? { collection: m[2], rkey: m[3] } : null;
}

export type Json =
  | null
  | boolean
  | number
  | string
  | Json[]
  | { [k: string]: Json };
export type JsonObject = { [k: string]: Json };

export type StoredRecord = {
  uri: string;
  collection: string;
  rkey: string;
  value: JsonObject;
};

/** Rich text as stored: plain text plus facets. */
export type RichText = {
  text: string;
  facets?: Facet[];
};
export type Facet = {
  index: { byteStart: number; byteEnd: number };
  features: ({ $type: string; uri: string } & JsonObject)[];
};

export function isRichText(v: unknown): v is RichText {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const keys = Object.keys(v);
  return (
    typeof (v as RichText).text === "string" &&
    keys.every((k) => k === "text" || k === "facets")
  );
}

export function readRecords(): StoredRecord[] {
  if (!existsSync(RECORDS)) return [];
  const out: StoredRecord[] = [];
  for (const collection of readdirSync(RECORDS).sort()) {
    const dir = join(RECORDS, collection);
    if (!statSync(dir).isDirectory()) continue;
    for (const file of readdirSync(dir).sort()) {
      if (!file.endsWith(".json")) continue;
      const rkey = file.slice(0, -".json".length);
      out.push({
        uri: `at://${REPO_DID}/${collection}/${rkey}`,
        collection,
        rkey,
        value: JSON.parse(readFileSync(join(dir, file), "utf8")),
      });
    }
  }
  return out;
}

export const toJson = (v: unknown) => JSON.stringify(v, null, 2) + "\n";

const BASE32 = "abcdefghijklmnopqrstuvwxyz234567";

/** CIDv1 of a blob as a PDS computes it: raw codec, sha2-256, base32. */
export function blobCid(bytes: Uint8Array): string {
  const digest = createHash("sha256").update(bytes).digest();
  const cid = Uint8Array.from([0x01, 0x55, 0x12, 0x20, ...digest]);
  let bits = 0;
  let value = 0;
  let out = "b";
  for (const b of cid) {
    value = ((value << 8) | b) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31];
  return out;
}

export const BLOB_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function writeRecords(records: StoredRecord[]) {
  for (const r of records) {
    const dir = join(RECORDS, r.collection);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${r.rkey}.json`), toJson(r.value));
  }
}

export function writeIndex(name: string, data: unknown) {
  const file = join(INDEX, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, toJson(data));
}

/** Every lexicon document, with its path relative to atproto/lexicons. */
export function readLexiconFiles(): { path: string; doc: JsonObject }[] {
  const files: { path: string; doc: JsonObject }[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir).sort()) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith(".json"))
        files.push({
          path: relative(LEXICONS, p),
          doc: JSON.parse(readFileSync(p, "utf8")),
        });
    }
  };
  walk(LEXICONS);
  return files;
}

export const readLexicons = () => readLexiconFiles().map((f) => f.doc);

/** Visit every value in a record with its JSON path, e.g. summary.facets[0]. */
export function walk(
  value: Json,
  visit: (v: Json, path: string) => void,
  path = "",
) {
  visit(value, path);
  if (Array.isArray(value))
    value.forEach((x, i) => walk(x, visit, `${path}[${i}]`));
  else if (value && typeof value === "object")
    for (const [k, x] of Object.entries(value))
      walk(x, visit, path ? `${path}.${k}` : k);
}
