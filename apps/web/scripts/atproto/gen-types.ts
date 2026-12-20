// Generates TypeScript types for the com.rednessproject lexicons into
// apps/web/src/data/lexicon.gen.ts, so the app's record types cannot drift
// from the schemas. Types only: the browser bundle gets no lexicon runtime.
//
// Naming: com.rednessproject.defs#richText -> RichText,
// com.rednessproject.person (main record) -> PersonRecord,
// com.rednessproject.person#identifiers -> PersonIdentifiers.
// knownValues become closed string unions: the app switches on them.
//
// Run from apps/web:  yarn atproto:types           (writes the file)
//                     yarn atproto:types --check   (fails if it is stale)

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { NS, readLexicons, REPO_ROOT } from "./repo.ts";

export const OUT = resolve(REPO_ROOT, "apps/web/src/data/lexicon.gen.ts");

type Schema = {
  type: string;
  description?: string;
  ref?: string;
  refs?: string[];
  items?: Schema;
  properties?: Record<string, Schema>;
  required?: string[];
  knownValues?: string[];
  enum?: string[];
  record?: Schema;
};
type LexiconDoc = { id: string; defs: Record<string, Schema> };

const pascal = (s: string) =>
  s.replace(/(^|[-_.])([a-zA-Z0-9])/g, (_, __, c: string) => c.toUpperCase());

function typeName(nsid: string, def: string, schema: Schema): string {
  if (nsid === `${NS}.defs`) return pascal(def);
  const base = pascal(nsid.split(".").pop()!);
  if (def !== "main") return base + pascal(def);
  return schema.type === "record" ? `${base}Record` : base;
}

/** Splits a ref into lexicon id and def name, resolving local #refs. */
function resolveRef(ref: string, from: string): [string, string] {
  const [nsid, def] = ref.split("#");
  return [nsid || from, def || "main"];
}

/** $type value of a def, as union members carry it. */
const typeId = ([nsid, def]: [string, string]) =>
  def === "main" ? nsid : `${nsid}#${def}`;

export function generate(docs: LexiconDoc[]): string {
  const byId = new Map(docs.map((d) => [d.id, d]));
  const nameOf = (ref: string, from: string) => {
    const [nsid, def] = resolveRef(ref, from);
    const schema = byId.get(nsid)?.defs[def];
    if (!schema) throw new Error(`${from}: unknown ref ${ref}`);
    return typeName(nsid, def, schema);
  };

  const comment = (text: string | undefined, indent: string) =>
    text ? `${indent}/** ${text.replace(/\*\//g, "*\\/")} */\n` : "";

  function type(s: Schema, from: string, indent: string): string {
    switch (s.type) {
      case "string": {
        const values = s.enum ?? s.knownValues;
        return values
          ? values.map((v) => JSON.stringify(v)).join(" | ")
          : "string";
      }
      case "integer":
        return "number";
      case "boolean":
        return "boolean";
      case "blob":
        return "BlobRef";
      case "unknown":
        return "unknown";
      case "ref":
        return nameOf(s.ref!, from);
      case "union":
        return s
          .refs!.map(
            (r) =>
              `Typed<${nameOf(r, from)}, ${JSON.stringify(typeId(resolveRef(r, from)))}>`,
          )
          .join(" | ");
      case "array": {
        const item = type(s.items!, from, indent);
        return /[|&]/.test(item) && !item.startsWith("{")
          ? `(${item})[]`
          : `${item}[]`;
      }
      case "object":
        return object(s, from, indent);
      default:
        throw new Error(`${from}: unsupported lexicon type ${s.type}`);
    }
  }

  function object(s: Schema, from: string, indent: string, extra = ""): string {
    const inner = indent + "  ";
    const required = new Set(s.required ?? []);
    const props = Object.entries(s.properties ?? {}).map(
      ([k, p]) =>
        comment(p.description, inner) +
        `${inner}${k}${required.has(k) ? "" : "?"}: ${type(p, from, inner)};\n`,
    );
    return `{\n${extra}${props.join("")}${indent}}`;
  }

  const out: string[] = [
    "// Generated from atproto/lexicons by apps/web/scripts/atproto/gen-types.ts.",
    "// Do not edit: change the lexicon, then run `yarn atproto:types` in apps/web.",
    "",
    `export const NS = ${JSON.stringify(NS)};`,
    "",
    "/** A union member: the def's fields plus the $type that names it. */",
    "export type Typed<T, Id extends string> = T & { $type: Id };",
    "",
    "export type BlobRef = {",
    '  $type: "blob";',
    "  ref: { $link: string };",
    "  mimeType: string;",
    "  size: number;",
    "};",
  ];
  const records: [string, string][] = [];

  for (const doc of [...docs].sort((a, b) => a.id.localeCompare(b.id))) {
    for (const [def, s] of Object.entries(doc.defs)) {
      const name = typeName(doc.id, def, s);
      out.push("", comment(s.description, "").trimEnd());
      if (s.type === "record") {
        records.push([doc.id.slice(NS.length + 1), name]);
        const $type = `  $type: ${JSON.stringify(doc.id)};\n`;
        out.push(
          `export type ${name} = ${object(s.record!, doc.id, "", $type)};`,
        );
      } else {
        out.push(`export type ${name} = ${type(s, doc.id, "")};`);
      }
    }
  }

  out.push(
    "",
    "/** Record type of each collection, by its name without the namespace. */",
    "export type RecordTypes = {",
    ...records.map(([c, n]) => `  ${c}: ${n};`),
    "};",
    "",
    "export type CollectionName = keyof RecordTypes;",
    "",
  );
  return out.filter((l, i) => l !== "" || out[i - 1] !== "").join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = generate(readLexicons() as unknown as LexiconDoc[]);
  if (process.argv.includes("--check")) {
    let current = "";
    try {
      current = readFileSync(OUT, "utf8");
    } catch {}
    if (current !== text) {
      console.error(
        `${OUT} is out of date with atproto/lexicons. Run \`yarn atproto:types\` in apps/web.`,
      );
      process.exit(1);
    }
    console.log("lexicon types are up to date");
  } else {
    writeFileSync(OUT, text);
    console.log(`wrote ${OUT}`);
  }
}
