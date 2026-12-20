// Checks every record in atproto/records:
//   - it is valid against its Lexicon (@atproto/lexicon)
//   - its record key is valid and its $type matches its folder
//   - every at:// link resolves to a record, of the expected collection, and
//     sits in a field this script knows the target collection of
//   - partial dates are YYYY, YYYY-MM or YYYY-MM-DD
//   - ROR IDs are well formed
//   - facets are in order, do not overlap and fall inside their text
//   - every blob has its file in atproto/blobs, with matching CID and size
//   - every portrait states its licence and source page
// and the files around them:
//   - each lexicon's id matches its path, and each record lexicon has a folder
//   - every file in atproto/blobs is used by a record
//   - every record named in mention-overrides.ts exists
//
// Run from apps/web:  yarn atproto:check

import { UnicodeString } from "@atproto/api";
import { jsonToLex, Lexicons } from "@atproto/lexicon";
import { isValidRecordKey } from "@atproto/syntax";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { blockedInRecord, extraSurfaces } from "./mention-overrides.ts";
import {
  BLOB_EXTENSION,
  BLOBS,
  blobCid,
  COLLECTIONS,
  isRichText,
  type Json,
  type JsonObject,
  NS,
  parseUri,
  readLexiconFiles,
  readRecords,
  RECORDS,
  type RichText,
  type StoredRecord,
  walk,
} from "./repo.ts";

const PARTIAL_DATE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;
/** A bare ROR ID: 0, six Crockford base32 characters, two check digits. */
const ROR_ID = /^0[0-9a-hjkmnp-tv-z]{6}\d{2}$/;
const ROR_FIELDS = new Set(["ror", "institutionRor"]);

/**
 * Which collections a link field may point at, by the field's last name.
 * A link in a field not listed here is reported, so a new link field cannot
 * go unchecked.
 */
const TARGETS: Record<string, string[]> = {
  person: [COLLECTIONS.person],
  member: [COLLECTIONS.person],
  authors: [COLLECTIONS.person],
  subject: [COLLECTIONS.organization, COLLECTIONS.project],
  theories: [COLLECTIONS.theory],
  theory: [COLLECTIONS.theory],
  argument: [COLLECTIONS.argument],
  question: [COLLECTIONS.question],
  operations: [COLLECTIONS.operation],
  keyPapers: [COLLECTIONS.paper],
  mostCitedPapers: [COLLECTIONS.paper],
  papers: [COLLECTIONS.paper],
  parent: [COLLECTIONS.theoryCategory],
  category: [COLLECTIONS.theoryCategory],
  // A facet's entity may name a record of any collection.
  uri: Object.values(COLLECTIONS),
};

/**
 * Portraits whose licence and source page have not been found yet. Remove a
 * person from this list once their portrait states both, or the portrait is
 * removed.
 */
const PORTRAITS_PENDING_LICENCE = new Set([
  "colin-mcginn",
  "johannes-kleiner",
  "masafumi-oizumi",
  "michael-graziano",
  "tim-ludwig",
]);

type LexSchema = { type?: string; ref?: string } & Record<string, unknown>;

/** Names of the properties that hold a com.rednessproject.defs#partialDate. */
function partialDateFields(docs: JsonObject[]): Set<string> {
  const fields = new Set<string>();
  const visit = (node: Json) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    const props = node.properties as Record<string, LexSchema> | undefined;
    for (const [name, s] of Object.entries(props ?? {}))
      if (s.type === "ref" && s.ref?.endsWith("#partialDate")) fields.add(name);
    Object.values(node).forEach(visit);
  };
  docs.forEach(visit);
  return fields;
}

export function validate(records: StoredRecord[]): string[] {
  const files = readLexiconFiles();
  const lex = new Lexicons();
  for (const { doc } of files) lex.add(doc as Parameters<Lexicons["add"]>[0]);
  const dateFields = partialDateFields(files.map((f) => f.doc));

  const problems = checkFiles(files, records);
  const uris = new Set(records.map((r) => r.uri));
  for (const r of records) {
    const at = `${r.collection}/${r.rkey}`;
    if (!isValidRecordKey(r.rkey)) problems.push(`${at}: invalid record key`);
    if (r.value.$type !== r.collection)
      problems.push(`${at}: $type is ${r.value.$type}`);
    if (!r.collection.startsWith(`${NS}.`))
      problems.push(`${at}: unknown collection`);
    try {
      lex.assertValidRecord(r.collection, jsonToLex(r.value as JsonObject));
    } catch (e) {
      problems.push(`${at}: ${(e as Error).message}`);
    }
    if (r.collection === COLLECTIONS.person)
      problems.push(...checkPortrait(r, at));

    walk(r.value, (v, path) => {
      const field =
        path
          .replace(/\[\d+\]/g, "")
          .split(".")
          .pop() ?? "";
      if (typeof v === "string" && v.startsWith("at://")) {
        const target = parseUri(v);
        if (!target)
          return problems.push(`${at} ${path}: link outside the repo: ${v}`);
        if (!uris.has(v)) problems.push(`${at} ${path}: broken link ${v}`);
        const allowed = TARGETS[field];
        if (!allowed)
          problems.push(
            `${at} ${path}: link in a field validate.ts has no target for; add "${field}" to TARGETS`,
          );
        else if (!allowed.includes(target.collection))
          problems.push(`${at} ${path}: links to a ${target.collection}`);
      }
      if (
        typeof v === "string" &&
        dateFields.has(field) &&
        !PARTIAL_DATE.test(v)
      )
        problems.push(`${at} ${path}: not a partial date: ${v}`);
      if (typeof v === "string" && ROR_FIELDS.has(field) && !ROR_ID.test(v))
        problems.push(`${at} ${path}: not a ROR ID: ${v}`);
      if (isRichText(v)) {
        const rich = v as RichText;
        const len = new UnicodeString(rich.text).length;
        let prevEnd = 0;
        for (const f of rich.facets ?? []) {
          const { byteStart, byteEnd } = f.index;
          if (byteStart < prevEnd || byteEnd <= byteStart || byteEnd > len)
            problems.push(
              `${at} ${path}: facet ${byteStart}-${byteEnd} out of order or range`,
            );
          prevEnd = byteEnd;
        }
      }
      if (v && typeof v === "object" && !Array.isArray(v) && v.$type === "blob")
        problems.push(...checkBlob(v as BlobJson, `${at} ${path}`));
    });
  }
  return problems;
}

/** Lexicon paths, record folders, unused blobs and stale mention overrides. */
function checkFiles(
  files: { path: string; doc: JsonObject }[],
  records: StoredRecord[],
): string[] {
  const problems: string[] = [];
  const recordLexicons = new Set<string>();
  for (const { path, doc } of files) {
    const id = String(doc.id);
    if (path !== `${id.replaceAll(".", "/")}.json`)
      problems.push(`lexicons/${path}: id is ${id}`);
    const main = (doc.defs as Record<string, LexSchema> | undefined)?.main;
    if (main?.type === "record") recordLexicons.add(id);
  }
  const visible = (dir: string) =>
    readdirSync(dir).filter((f) => !f.startsWith("."));
  const folders = new Set(visible(RECORDS));
  const known = new Set(Object.values(COLLECTIONS) as string[]);
  for (const id of recordLexicons) {
    if (!folders.has(id)) problems.push(`records/${id}: folder missing`);
    if (!known.has(id))
      problems.push(`${id}: not in COLLECTIONS in scripts/atproto/repo.ts`);
  }
  for (const folder of folders)
    if (!recordLexicons.has(folder))
      problems.push(`records/${folder}: no record lexicon with this id`);

  const used = new Set<string>();
  for (const r of records)
    walk(r.value, (v) => {
      if (v && typeof v === "object" && !Array.isArray(v) && v.$type === "blob")
        used.add((v as BlobJson).ref.$link);
    });
  for (const file of visible(BLOBS))
    if (!used.has(file.split(".")[0]!))
      problems.push(`blobs/${file}: no record uses it`);

  const rkeys = new Set(records.map((r) => `${r.collection}/${r.rkey}`));
  for (const key of [
    ...Object.keys(extraSurfaces),
    ...Object.keys(blockedInRecord),
  ]) {
    const [name, rkey] = key.split("/");
    if (!rkeys.has(`${NS}.${name}/${rkey}`))
      problems.push(`mention-overrides.ts: no record ${key}`);
  }
  return problems;
}

function checkPortrait(r: StoredRecord, at: string): string[] {
  const portrait = r.value.portrait as
    | { license?: string; sourcePage?: string }
    | undefined;
  if (!portrait || PORTRAITS_PENDING_LICENCE.has(r.rkey)) return [];
  return [
    ...(portrait.license ? [] : [`${at} portrait: no license`]),
    ...(portrait.sourcePage ? [] : [`${at} portrait: no sourcePage`]),
  ];
}

type BlobJson = { ref: { $link: string }; mimeType: string; size: number };

function checkBlob(blob: BlobJson, at: string): string[] {
  const cid = blob.ref.$link;
  const file = join(BLOBS, `${cid}.${BLOB_EXTENSION[blob.mimeType] ?? "bin"}`);
  if (!existsSync(file)) return [`${at}: blob file missing: ${file}`];
  const bytes = readFileSync(file);
  if (blobCid(bytes) !== cid)
    return [`${at}: blob file does not hash to ${cid}`];
  if (bytes.length !== blob.size)
    return [`${at}: blob size is ${bytes.length}, record says ${blob.size}`];
  return [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const records = readRecords();
  const problems = validate(records);
  for (const p of problems) console.error(p);
  console.log(`${records.length} records, ${problems.length} problems`);
  if (problems.length) process.exit(1);
}
