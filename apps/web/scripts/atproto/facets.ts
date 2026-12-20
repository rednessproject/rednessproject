// Finds mentions of people, theories, projects, organizations, arguments
// and papers in every rich-text field and stores them as facets. Facets are
// recomputed from scratch each run; correct mistakes in mention-overrides.ts.
//
// Run from apps/web:  yarn atproto:facets   (rewrites atproto/records)

import { UnicodeString } from "@atproto/api";
import { fileURLToPath } from "node:url";

import { buildIndex } from "./build-index.ts";
import {
  blockedInRecord,
  blockedSurfaces,
  extraSurfaces,
} from "./mention-overrides.ts";
import {
  COLLECTIONS,
  type Facet,
  FACET,
  isRichText,
  type Json,
  parseUri,
  readRecords,
  type RichText,
  type StoredRecord,
  walk,
  writeRecords,
} from "./repo.ts";

type Surface = { text: string; uri: string; caseInsensitive: boolean };

const shortName = (collection: string) =>
  Object.entries(COLLECTIONS).find(([, nsid]) => nsid === collection)?.[0] ??
  collection;
const recordKey = (r: StoredRecord) => `${shortName(r.collection)}/${r.rkey}`;

const str = (v: Json | undefined) => (typeof v === "string" ? v : null);
const words = (s: string) => s.trim().split(/\s+/).length;

// Words that start sentences or clauses; a capitalised one before a surname
// does not make it someone else's first name.
const FUNCTION_WORDS = new Set(
  "The A An In On For As At By To Of And But Or Nor So Yet While When Where With Without Unlike Like According After Before Both Each Following Since Under Over Through Against Between Building Drawing Here There This That These Those Its His Her Their Our Following Then Thus Hence However Although Though Because If Unless Whereas Per Via Alongside Including".split(
    " ",
  ),
);

/** "Substitution Argument" -> "Substitution Arguments", "Theory" -> "Theories". */
const plural = (name: string) =>
  /[^aeiou]y$/i.test(name)
    ? name.replace(/y$/i, "ies")
    : /(s|x|z|ch|sh)$/i.test(name)
      ? `${name}es`
      : `${name}s`;

/** Names a record goes by, with the case rule for each. */
function surfacesFor(r: StoredRecord): Surface[] {
  const v = r.value;
  const out: Surface[] = [];
  const add = (text: string | null, caseInsensitive: boolean) => {
    const t = text?.replace(/\s+/g, " ").trim();
    if (t && t.length >= 3) out.push({ text: t, uri: r.uri, caseInsensitive });
  };
  switch (shortName(r.collection)) {
    case "person": {
      // Full names and aliases, exact case. Single names (Aristotle) too.
      for (const n of [str(v.name), ...((v.aliases as string[]) ?? [])])
        add(n?.replace(/\s*\(.*?\)\s*/g, " ") ?? null, false);
      break;
    }
    case "theory": {
      if (v.kind !== "theory") break;
      const name = str(v.name)!;
      // One-word names (Emergence, Functionalism) are ordinary words in prose.
      if (words(name) >= 2) {
        // "integrated information theory" is written in lower case too;
        // "theory of mind" in lower case is the general concept.
        const ci = words(name) >= 3 && /\btheor(y|ies)$/i.test(name);
        add(name, ci);
        if (/^The /.test(name)) add(name.slice(4), ci);
        // "global workspace and higher-order theories"
        if (/\p{L}$/u.test(name)) add(plural(name), ci);
      }
      const abbr = str(v.abbreviation);
      if (abbr && abbr.length >= 3) add(abbr, false);
      break;
    }
    case "project": {
      add(str(v.name), false);
      add(str(v.fullName), false);
      break;
    }
    case "organization": {
      const name = str(v.name)!;
      // "(ASSC)" is an abbreviation; "(Melloni)" is not.
      const abbr = name.match(
        /\(([A-Z][A-Za-z0-9&-]*[A-Z][A-Za-z0-9&-]*)\)\s*$/,
      )?.[1];
      add(name, false);
      if (abbr) {
        add(name.replace(/\s*\([^)]*\)\s*$/, ""), false);
        add(abbr, false);
      }
      break;
    }
    case "argument": {
      for (const part of str(v.name)!.split(/\s+\/\s+/)) {
        const name = part.replace(/[?]$/, "");
        // Argument names are terms of art, also written in lower case
        // ("the inverted spectrum", "blindsight").
        add(name, true);
        if (/^The /.test(name) && words(name) >= 3) add(name.slice(4), true);
        // "the unfolding and substitution arguments"
        if (words(name) >= 2 && /\p{L}$/u.test(name))
          add(plural(name.replace(/^The /, "")), true);
      }
      break;
    }
    case "paper": {
      // Books and papers named in prose, e.g. "The Conscious Mind". Short
      // titles ("Consciousness") are ordinary words.
      const title = str(v.title)!.replace(/[.]$/, "");
      if (words(title) >= 3 && title.length >= 15 && !/[:?]/.test(title))
        add(title, false);
      break;
    }
  }
  for (const s of extraSurfaces[recordKey(r)] ?? []) add(s, true);
  return out;
}

const escape = (s: string) =>
  s
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/['’]/g, "['’]")
    // "fading qualia" is also written "fading-qualia", and "Mind, Brain, and
    // Consciousness" without the serial comma.
    .replace(/,?[-–—\s]+/g, ",?[\\s\\-–—]+");

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/,?[-–—\s]+/g, " ");

type Matcher = {
  regex: RegExp;
  lookup: Map<
    string,
    { uri: string; caseInsensitive: boolean; exact: Set<string> }
  >;
};

function buildMatcher(surfaces: Surface[]): Matcher {
  const blocked = new Set(blockedSurfaces.map(norm));
  const byNorm = new Map<string, Surface[]>();
  for (const s of surfaces) {
    const k = norm(s.text);
    if (blocked.has(k)) continue;
    byNorm.set(k, [...(byNorm.get(k) ?? []), s]);
  }
  const lookup: Matcher["lookup"] = new Map();
  for (const [k, ss] of byNorm) {
    // A name two records share links to neither.
    if (new Set(ss.map((s) => s.uri)).size > 1) continue;
    lookup.set(k, {
      uri: ss[0].uri,
      caseInsensitive: ss.some((s) => s.caseInsensitive),
      exact: new Set(ss.map((s) => s.text.replace(/\s+/g, " "))),
    });
  }
  const alts = [...lookup.keys()]
    .sort((a, b) => b.length - a.length)
    .map((k) => escape([...lookup.get(k)!.exact][0]));
  const regex = alts.length
    ? new RegExp(
        `(?<![\\p{L}\\p{N}_])(?:${alts.join("|")})(?![\\p{L}\\p{N}_])`,
        "giu",
      )
    : /$^/gu;
  return { regex, lookup };
}

type Span = { start: number; end: number; feature: Facet["features"][number] };

const URL_RE = /https?:\/\/[^\s<>"')\]]+/g;

function matchText(
  text: string,
  matcher: Matcher,
  self: string,
  related: Map<string, string>,
  surnames: Map<string, string>,
  blocked: Set<string>,
  shortened: string[],
): Span[] {
  const spans: Span[] = [];
  const free = (s: number, e: number) =>
    spans.every((x) => e <= x.start || s >= x.end);

  for (const m of text.matchAll(URL_RE)) {
    const url = m[0].replace(/[.,;:!?]+$/, "");
    spans.push({
      start: m.index!,
      end: m.index! + url.length,
      feature: { $type: `${FACET}#link`, uri: url },
    });
  }

  const found = new Set<string>();
  const accept = (name: string) => {
    const hit = matcher.lookup.get(norm(name));
    if (!hit || hit.uri === self || blocked.has(norm(name))) return null;
    if (!hit.caseInsensitive && !hit.exact.has(name.replace(/\s+/g, " ")))
      return null;
    return hit;
  };
  const re = new RegExp(matcher.regex.source, matcher.regex.flags);
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const start = m.index;
    // A phrase blocked in this record names something else as a whole.
    if (blocked.has(norm(m[0]))) {
      re.lastIndex = start + m[0].length;
      continue;
    }
    // A rejected match can start with a name that is accepted: "mad pain and
    // Martian pain" in lower case is not the paper title, but it starts with
    // "mad pain". Try ever shorter prefixes, then move on to the next word,
    // so "The unfolding argument" falls back to "unfolding argument".
    let name = m[0];
    let hit = accept(name);
    while (!hit) {
      const cut = name.search(/[\s\-–—,]+[^\s\-–—,]*$/u);
      if (cut <= 0) break;
      name = name.slice(0, cut);
      hit = accept(name);
    }
    const end = start + name.length;
    if (!hit || !free(start, end)) {
      re.lastIndex = start + 1;
      continue;
    }
    re.lastIndex = end;
    spans.push({
      start,
      end,
      feature: { $type: `${FACET}#entity`, uri: hit.uri },
    });
    found.add(hit.uri);
  }

  // Names joined with "and", "or" or a comma can share their last words:
  // "mad and Martian pain" names "mad pain" too. Each conjunct before a
  // matched name links to the record its words plus the shared tail name.
  for (const s of spans.slice()) {
    if (!s.feature.$type.endsWith("#entity")) continue;
    const name = text.slice(s.start, s.end);
    const wordStarts = [...name.matchAll(/[\s\-–—]+/g)].map(
      (m) => s.start + m.index! + m[0].length,
    );
    // Shortest shared tail first: "pain" before "Martian pain".
    for (const tailStart of wordStarts.reverse()) {
      const tail = text.slice(tailStart, s.end);
      let cursor = s.start;
      let linked = false;
      for (;;) {
        const sep = text
          .slice(0, cursor)
          .match(/(?:,\s*(?:and|or)\s+|,\s+|\s+(?:and|or)\s+)$/u);
        if (!sep) break;
        const before = cursor - sep[0].length;
        const head = text.slice(0, before);
        // A conjunct linked under its own name ("Higher-Order Thought, ...
        // theories") continues the list.
        const linkedConj = spans.find(
          (x) => x.end === before && x.feature.$type.endsWith("#entity"),
        );
        if (linkedConj) {
          cursor = linkedConj.start;
          continue;
        }
        let hitSpan: Span | null = null;
        // Longest conjunct first, up to three words.
        for (let n = 3; n >= 1 && !hitSpan; n--) {
          const conj = head.match(
            new RegExp(
              `(?:[\\p{L}\\p{N}'’]+[\\s\\-–—]+){${n - 1}}[\\p{L}\\p{N}'’]+$`,
              "u",
            ),
          );
          if (!conj) continue;
          const start = before - conj[0].length;
          if (start > 0 && /[\p{L}\p{N}_]/u.test(text[start - 1])) continue;
          const candidate = `${conj[0]} ${tail}`;
          const hit = matcher.lookup.get(norm(candidate));
          if (!hit || hit.uri === self || hit.uri === s.feature.uri) continue;
          if (blocked.has(norm(candidate))) continue;
          if (
            !hit.caseInsensitive &&
            !hit.exact.has(candidate.replace(/\s+/g, " "))
          )
            continue;
          if (!free(start, before)) continue;
          hitSpan = {
            start,
            end: before,
            feature: { $type: `${FACET}#entity`, uri: hit.uri },
          };
        }
        if (!hitSpan) break;
        spans.push(hitSpan);
        found.add(hitSpan.feature.uri);
        linked = true;
        cursor = hitSpan.start;
      }
      if (linked) {
        shortened.push(text.slice(cursor, s.end));
        break;
      }
    }
  }

  // Surnames alone ("Tononi") link to a person the record already involves,
  // or one named in full elsewhere in the same text.
  const candidates = new Map<string, Set<string>>();
  const addSurname = (uri: string) => {
    const s = surnames.get(uri);
    if (s) candidates.set(s, new Set([...(candidates.get(s) ?? []), uri]));
  };
  for (const uri of related.keys()) addSurname(uri);
  for (const uri of found)
    if (parseUri(uri)?.collection === COLLECTIONS.person) addSurname(uri);
  for (const [surname, uris] of candidates) {
    if (uris.size > 1 || blocked.has(norm(surname))) continue;
    const uri = [...uris][0];
    if (uri === self) continue;
    const re = new RegExp(
      `(?<![\\p{L}\\p{N}_.-])${escape(surname)}(?![\\p{L}\\p{N}_])`,
      "gu",
    );
    for (const m of text.matchAll(re)) {
      const start = m.index!;
      const end = start + m[0].length;
      const before = text
        .slice(0, start)
        .match(/([\p{Lu}][\p{L}.'’-]*)\s+$/u)?.[1];
      if (before && !FUNCTION_WORDS.has(before)) continue; // someone else's first name
      if (!free(start, end)) continue;
      spans.push({ start, end, feature: { $type: `${FACET}#entity`, uri } });
    }
  }
  return spans.sort((a, b) => a.start - b.start);
}

function toFacets(text: string, spans: Span[]): Facet[] {
  const u = new UnicodeString(text);
  return spans.map((s) => ({
    index: {
      byteStart: u.utf16IndexToUtf8Index(s.start),
      byteEnd: u.utf16IndexToUtf8Index(s.end),
    },
    features: [s.feature],
  }));
}

/** Recompute the facets of every rich-text field, in place. */
export function addFacets(records: StoredRecord[]) {
  const matcher = buildMatcher(records.flatMap(surfacesFor));

  const surnames = new Map<string, string>();
  for (const r of records)
    if (r.collection === COLLECTIONS.person) {
      const tokens = String(r.value.name)
        .replace(/\(.*?\)/g, "")
        .trim()
        .split(/\s+/);
      const last = tokens[tokens.length - 1];
      if (tokens.length >= 2 && last.length >= 3 && /^\p{Lu}/u.test(last))
        surnames.set(r.uri, last);
    }

  // People each record involves: its own person links, plus members of an
  // organization or project.
  const members = new Map<string, Set<string>>();
  for (const r of records)
    if (r.collection === COLLECTIONS.membership) {
      const subject = String(r.value.subject);
      members.set(
        subject,
        new Set([...(members.get(subject) ?? []), String(r.value.member)]),
      );
    }

  const report = {
    texts: 0,
    entities: 0,
    links: 0,
    shortened: [] as string[],
  };
  for (const r of records) {
    const related = new Map<string, string>();
    walk(r.value, (v, path) => {
      if (
        typeof v === "string" &&
        parseUri(v)?.collection === COLLECTIONS.person &&
        !path.includes("facets")
      )
        related.set(v, path);
    });
    for (const m of members.get(r.uri) ?? []) related.set(m, "membership");
    const blocked = new Set((blockedInRecord[recordKey(r)] ?? []).map(norm));

    walk(r.value, (v) => {
      if (!isRichText(v)) return;
      const rich = v as RichText;
      const shortened: string[] = [];
      const spans = matchText(
        rich.text,
        matcher,
        r.uri,
        related,
        surnames,
        blocked,
        shortened,
      );
      for (const s of shortened)
        report.shortened.push(`${recordKey(r)}: "${s}"`);
      if (spans.length) rich.facets = toFacets(rich.text, spans);
      else delete rich.facets;
      report.texts++;
      for (const s of spans)
        report[s.feature.$type.endsWith("#link") ? "links" : "entities"]++;
    });
  }
  return report;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const records = readRecords();
  const report = addFacets(records);
  writeRecords(records);
  buildIndex(records);
  console.log(
    `facets: ${report.entities} entity, ${report.links} link, in ${report.texts} texts`,
  );
  // Linked, but clearer with every name written out in full.
  if (report.shortened.length)
    console.log(
      `names sharing their last words; write them in full:\n  ${report.shortened.join("\n  ")}`,
    );
}
