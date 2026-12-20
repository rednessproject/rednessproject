// Builds the app's linked view of the ATProto records in atproto/records.
// Records link one way by at:// URI; this module resolves those links and
// derives the reverse ones (a person's labs, a theory's projects, mentions).
import repo from "virtual:atproto-repo";

import { NS, PAGE_SEGMENT, REPO_DID } from "./ids";
import {
  type AgentRef,
  type CollectionName,
  type ArgumentKind,
  type PaperRecord,
  type QuestionRole,
  type RecordTypes,
  type Relation,
  type RichText,
  type TheoryKind,
  type TimelineEvent,
  type Verdict,
} from "./lexicon";

// ---- records ---------------------------------------------------------------

type Stored<C extends CollectionName> = {
  uri: string;
  rkey: string;
  /** scripts/atproto/vite-plugin.ts strips $type and createdAt. */
  value: Omit<RecordTypes[C], "$type" | "createdAt">;
};

const byCollection = new Map<string, Stored<CollectionName>[]>();
const recordByUri = new Map<
  string,
  { collection: string; rkey: string; value: unknown }
>();
for (const r of repo) {
  const uri = `at://${REPO_DID}/${r.collection}/${r.rkey}`;
  const list = byCollection.get(r.collection) ?? [];
  list.push({ uri, rkey: r.rkey, value: r.value as never });
  byCollection.set(r.collection, list);
  recordByUri.set(uri, r);
}

function all<C extends CollectionName>(c: C): Stored<C>[] {
  return (byCollection.get(`${NS}.${c}`) ?? []) as Stored<C>[];
}

/** Collection name and record key of an at:// URI in this repo. */
export function parseUri(
  uri: string,
): { collection: CollectionName; rkey: string } | null {
  const m = uri.match(/^at:\/\/[^/]+\/([^/]+)\/([^/]+)$/);
  if (!m?.[1] || !m[2] || !m[1].startsWith(`${NS}.`)) return null;
  return {
    collection: m[1].slice(NS.length + 1) as CollectionName,
    rkey: m[2],
  };
}

const rkeyOf = (uri: string | undefined) =>
  uri ? (parseUri(uri)?.rkey ?? null) : null;

// ---- view types ------------------------------------------------------------

export type EntityKind =
  | "theory"
  | "person"
  | "project"
  | "lab"
  | "question"
  | "argument";

/** Someone who holds a theory or wrote a paper; `id` is null without a person page. */
export type Agent = { id: string | null; name: string };

export type Paper = {
  id: string;
  title: string;
  year: number | null;
  venue: string | null;
  /** DOI, OpenAlex or other link to read it. */
  url: string | null;
  authors: Agent[];
  citations: number | null;
  note: RichText | null;
};

export type TimelineEntry = {
  date: string | null;
  description: RichText;
  source: string | null;
};

export type Affiliation = {
  kind: "project" | "lab";
  id: string;
  name: string;
  role: string | null;
  section: string | null;
  institution: string | null;
  joined: string | null;
  left: string | null;
  former: boolean;
  source: string | null;
};

export type Member = {
  personId: string;
  name: string;
  role: string | null;
  section: string | null;
  institution: string | null;
  joined: string | null;
  left: string | null;
  former: boolean;
  note: RichText | null;
};

export type Social = {
  x: string | null;
  bluesky: string | null;
  mastodon: string | null;
};

export type Portrait = {
  src: string;
  author: string | null;
  license: string | null;
  sourcePage: string | null;
};

export type Person = {
  id: string;
  name: string;
  aliases: string[];
  lifespan: string | null;
  /** Curated title, else the Wikidata description. */
  title: string | null;
  /** Curated institution, else the last one OpenAlex knows. */
  institution: string | null;
  website: string | null;
  bio: RichText | null;
  /** The person's own ATProto DID. */
  account: string | null;
  social: Social;
  orcid: string | null;
  openalex: string | null;
  wikipedia: string | null;
  scholar: string | null;
  /** Show the X profile photo when there is no portrait. */
  xAvatar: boolean;
  portrait: Portrait | null;
  metrics: {
    works: number | null;
    citations: number | null;
    hIndex: number | null;
  } | null;
  keyPapers: Paper[];
  mostCitedPapers: Paper[];
  affiliations: Affiliation[];
  /** Arguments they authored. */
  arguments: string[];
  /** Theories they hold. */
  theories: string[];
};

export type Theory = {
  id: string;
  name: string;
  kind: TheoryKind;
  abbreviation: string | null;
  /** Top-level category name. */
  category: string | null;
  subcategory: string | null;
  summary: RichText | null;
  proponents: Agent[];
  keyPapers: Paper[];
  sources: string[];
};

export type TheoryCategory = {
  id: string;
  name: string;
  subcategories: { id: string; name: string }[];
};

export type ProjectNode = {
  id: string;
  name: string;
  fullName: string | null;
  url: string | null;
  description: RichText | null;
  funding: RichText | null;
  program: RichText | null;
  start: string | null;
  end: string | null;
  status: string | null;
  statusNote: RichText | null;
  theories: string[];
  timeline: TimelineEntry[];
  papers: Paper[];
  members: Member[];
  memberIds: string[];
};

export type LabNode = {
  id: string;
  name: string;
  kind: string | null;
  institution: string | null;
  location: string | null;
  url: string | null;
  description: RichText | null;
  founded: string | null;
  timeline: TimelineEntry[];
  members: Member[];
  memberIds: string[];
};

/** An argument's link to a question, or a question's link to an argument. */
export type QuestionLink = {
  /** The question's id on an argument, the argument's id on a question. */
  id: string;
  role: QuestionRole;
  claim: string | null;
};

export type Argument = {
  id: string;
  name: string;
  kind: ArgumentKind;
  foundational: boolean;
  scenarioLabel: boolean;
  origin: RichText | null;
  investigates: RichText;
  scenario: RichText | null;
  conclusion: RichText | null;
  responses: RichText[];
  /** The most central question first. */
  questions: QuestionLink[];
  operations: string[];
  /** Earlier arguments this one depends on. */
  related: { id: string; relation: Relation }[];
  /** Later arguments that depend on this one. */
  relatedFrom: { id: string; relation: Relation }[];
  authors: string[];
  papers: Paper[];
};

export type Question = {
  id: string;
  n: number;
  title: string;
  question: RichText;
  notes: RichText[];
  arguments: QuestionLink[];
};

export type Operation = {
  id: string;
  name: string;
  manipulates: RichText;
  /** Arguments that make this move. */
  arguments: string[];
};

export type Prediction = {
  scenario: string;
  verdicts: { theoryId: string | null; label: string; verdict: Verdict }[];
};

// ---- papers ----------------------------------------------------------------

const personName = new Map(all("person").map((p) => [p.rkey, p.value.name]));

function agentOf(a: AgentRef): Agent {
  if (!("person" in a)) return { id: null, name: a.name };
  const id = rkeyOf(a.person);
  return { id, name: personName.get(id ?? "") ?? id ?? "" };
}

function paperUrl(p: Pick<PaperRecord, "doi" | "openalex" | "url">) {
  if (p.doi) return `https://doi.org/${p.doi}`;
  if (p.openalex) return `https://openalex.org/${p.openalex}`;
  return p.url ?? null;
}

const papersById = new Map<string, Paper>(
  all("paper").map((p) => [
    p.rkey,
    {
      id: p.rkey,
      title: p.value.title,
      year: p.value.year ?? null,
      venue: p.value.venue ?? null,
      url: paperUrl(p.value),
      authors: (p.value.authors ?? []).map(agentOf),
      citations: p.value.citedByCount ?? null,
      note: p.value.note ?? null,
    },
  ]),
);
const papers = (uris: string[] | undefined): Paper[] =>
  (uris ?? []).flatMap((u) => {
    const p = papersById.get(rkeyOf(u) ?? "");
    return p ? [p] : [];
  });

const timeline = (events: TimelineEvent[] | undefined): TimelineEntry[] =>
  (events ?? []).map((e) => ({
    date: e.date ?? null,
    description: e.description,
    source: e.source ?? null,
  }));

// ---- people ----------------------------------------------------------------

const blobSrc = (cid: string, mime: string) =>
  `/blobs/${cid}.${mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg"}`;

const capitalise = (s: string | undefined) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1) : null;

const people = new Map<string, Person>();
for (const { rkey, value: v } of all("person")) {
  people.set(rkey, {
    id: rkey,
    name: v.name,
    aliases: v.aliases ?? [],
    lifespan: v.lifespan ?? null,
    title: v.title ?? capitalise(v.external?.description),
    institution: v.institution ?? v.external?.institution ?? null,
    website: v.website ?? v.external?.website ?? null,
    bio: v.bio ?? null,
    account: v.account ?? null,
    social: {
      x: v.social?.x ?? null,
      bluesky: v.social?.bluesky ?? null,
      mastodon: v.social?.mastodon ?? null,
    },
    orcid: v.identifiers?.orcid ?? null,
    openalex: v.identifiers?.openalex ?? null,
    wikipedia: v.identifiers?.wikipedia ?? null,
    scholar: v.identifiers?.googleScholar ?? null,
    xAvatar: !!v.social?.useXAvatar,
    portrait: v.portrait
      ? {
          src: blobSrc(v.portrait.image.ref.$link, v.portrait.image.mimeType),
          author: v.portrait.author ?? null,
          license: v.portrait.license ?? null,
          sourcePage: v.portrait.sourcePage ?? null,
        }
      : null,
    metrics: v.metrics
      ? {
          works: v.metrics.works ?? null,
          citations: v.metrics.citations ?? null,
          hIndex: v.metrics.hIndex ?? null,
        }
      : null,
    keyPapers: papers(v.keyPapers),
    mostCitedPapers: papers(v.mostCitedPapers),
    affiliations: [],
    arguments: [],
    theories: [],
  });
}

// ---- theories --------------------------------------------------------------

const categoryRecords = new Map(
  all("theoryCategory").map((c) => [c.rkey, c.value]),
);

/** Categories from physicalist to nonphysicalist, with their subcategories. */
export const theoryCategories: TheoryCategory[] = all("theoryCategory")
  .filter((c) => !c.value.parent)
  .sort((a, b) => a.value.position - b.value.position)
  .map((c) => ({
    id: c.rkey,
    name: c.value.name,
    subcategories: all("theoryCategory")
      .filter((s) => s.value.parent === c.uri)
      .sort((a, b) => a.value.position - b.value.position)
      .map((s) => ({ id: s.rkey, name: s.value.name })),
  }));

export const THEORY_CATEGORIES = theoryCategories.map((c) => c.name);

function categoryNames(uri: string | undefined) {
  const c = categoryRecords.get(rkeyOf(uri) ?? "");
  if (!c) return { category: null, subcategory: null };
  if (!c.parent) return { category: c.name, subcategory: null };
  return {
    category: categoryRecords.get(rkeyOf(c.parent) ?? "")?.name ?? null,
    subcategory: c.name,
  };
}

const byName = <T extends { name: string }>(a: T, b: T) =>
  a.name.localeCompare(b.name);

export const theories: Theory[] = all("theory")
  .map(({ rkey, value: v }) => ({
    id: rkey,
    name: v.name,
    kind: v.kind,
    abbreviation: v.abbreviation ?? null,
    ...categoryNames(v.category),
    summary: v.summary ?? null,
    proponents: (v.proponents ?? []).map(agentOf),
    keyPapers: papers(v.keyPapers),
    sources: v.sources ?? [],
  }))
  .sort(byName);

/** Entries that are theories proper, excluding overviews and topic sections. */
export const properTheories = theories.filter((t) => t.kind === "theory");

for (const t of theories)
  if (t.kind !== "overview")
    for (const a of t.proponents) {
      const p = a.id ? people.get(a.id) : undefined;
      if (p && !p.theories.includes(t.id)) p.theories.push(t.id);
    }

// ---- projects, labs and memberships ----------------------------------------

const membersOf = new Map<string, Member[]>();
const memberships = all("membership").sort(
  (a, b) => (a.value.position ?? 0) - (b.value.position ?? 0),
);
for (const { value: m } of memberships) {
  const personId = rkeyOf(m.member);
  const person = personId ? people.get(personId) : undefined;
  if (!person) continue;
  const list = membersOf.get(m.subject) ?? [];
  list.push({
    personId: person.id,
    name: person.name,
    role: m.role ?? null,
    section: m.section ?? null,
    institution: m.institution ?? null,
    joined: m.joined ?? null,
    left: m.left ?? null,
    former: !!m.former,
    note: m.note ?? null,
  });
  membersOf.set(m.subject, list);
}

const uniqueIds = (ms: Member[]) => [...new Set(ms.map((m) => m.personId))];

export const projects: ProjectNode[] = all("project")
  .map(({ uri, rkey, value: v }) => {
    const members = membersOf.get(uri) ?? [];
    return {
      id: rkey,
      name: v.name,
      fullName: v.fullName ?? null,
      url: v.url ?? null,
      description: v.description ?? null,
      funding: v.funding ?? null,
      program: v.program ?? null,
      start: v.start ?? null,
      end: v.end ?? null,
      status: v.status ?? null,
      statusNote: v.statusNote ?? null,
      theories: (v.theories ?? []).flatMap((u) => rkeyOf(u) ?? []),
      timeline: timeline(v.timeline),
      papers: papers(v.papers),
      members,
      memberIds: uniqueIds(members),
    };
  })
  .sort(byName);

export const labs: LabNode[] = all("organization")
  .map(({ uri, rkey, value: v }) => {
    const members = membersOf.get(uri) ?? [];
    return {
      id: rkey,
      name: v.name,
      kind: v.kind ?? null,
      institution: v.institution ?? null,
      location: v.location ?? null,
      url: v.url ?? null,
      description: v.description ?? null,
      founded: v.founded ?? null,
      timeline: timeline(v.timeline),
      members,
      memberIds: uniqueIds(members),
    };
  })
  .sort(byName);

for (const { value: m } of memberships) {
  const person = people.get(rkeyOf(m.member) ?? "");
  const target = parseUri(m.subject);
  if (!person || !target) continue;
  const kind = target.collection === "project" ? "project" : "lab";
  const node = (kind === "project" ? projects : labs).find(
    (x) => x.id === target.rkey,
  );
  if (!node) continue;
  person.affiliations.push({
    kind,
    id: node.id,
    name: node.name,
    role: m.role ?? null,
    section: m.section ?? null,
    institution: m.institution ?? null,
    joined: m.joined ?? null,
    left: m.left ?? null,
    former: !!m.former,
    source: m.source ?? null,
  });
}

/** Projects that test a theory. */
export function projectsForTheory(theoryId: string): ProjectNode[] {
  return projects.filter((p) => p.theories.includes(theoryId));
}

// ---- questions and arguments -----------------------------------------------

export const questions: Question[] = all("question")
  .sort((a, b) => a.value.position - b.value.position)
  .map(({ rkey, value: v }) => ({
    id: rkey,
    n: v.position,
    title: v.title,
    question: v.question,
    notes: v.notes ?? [],
    arguments: [],
  }));

const questionOrder = new Map(questions.map((q, i) => [q.id, i]));

/** Arguments by their most central question, foundational ones first. */
export const args: Argument[] = all("argument")
  .map(({ rkey, value: v }) => ({
    id: rkey,
    name: v.name,
    kind: v.kind,
    foundational: !!v.foundational,
    scenarioLabel: !!v.scenarioLabel,
    origin: v.origin ?? null,
    investigates: v.investigates,
    scenario: v.scenario ?? null,
    conclusion: v.conclusion ?? null,
    responses: v.responses ?? [],
    questions: v.questions.flatMap((q) => {
      const id = rkeyOf(q.question);
      return id ? [{ id, role: q.role, claim: q.claim ?? null }] : [];
    }),
    operations: (v.operations ?? []).flatMap((u) => rkeyOf(u) ?? []),
    related: (v.related ?? []).flatMap((r) => {
      const id = rkeyOf(r.argument);
      return id ? [{ id, relation: r.relation }] : [];
    }),
    relatedFrom: [] as Argument["relatedFrom"],
    authors: (v.authors ?? []).flatMap((u) => rkeyOf(u) ?? []),
    papers: papers(v.papers),
  }))
  .sort(
    (a, b) =>
      (questionOrder.get(a.questions[0]?.id ?? "") ?? 99) -
        (questionOrder.get(b.questions[0]?.id ?? "") ?? 99) ||
      Number(b.foundational) - Number(a.foundational) ||
      a.name.localeCompare(b.name),
  );

const argumentById = new Map(args.map((a) => [a.id, a]));
const questionById = new Map(questions.map((q) => [q.id, q]));

for (const a of args) {
  for (const q of a.questions)
    questionById.get(q.id)?.arguments.push({ ...q, id: a.id });
  for (const r of a.related)
    argumentById
      .get(r.id)
      ?.relatedFrom.push({ id: a.id, relation: r.relation });
  for (const id of a.authors) {
    const person = people.get(id);
    if (person && !person.arguments.includes(a.id)) person.arguments.push(a.id);
  }
}

export const operations: Operation[] = all("operation")
  .sort((a, b) => a.value.position - b.value.position)
  .map(({ rkey, value: v }) => ({
    id: rkey,
    name: v.name,
    manipulates: v.manipulates,
    arguments: args.filter((a) => a.operations.includes(rkey)).map((a) => a.id),
  }));

/** Theory verdicts on an argument's scenario, by argument id. */
export const predictions = new Map<string, Prediction>(
  all("prediction").map(({ value: v }) => [
    rkeyOf(v.argument) ?? "",
    {
      scenario: v.scenario,
      verdicts: v.verdicts.map((x) => ({
        theoryId: rkeyOf(x.theory),
        label: x.label,
        verdict: x.verdict,
      })),
    },
  ]),
);

// ---- links and mentions ----------------------------------------------------

/** Where an at:// URI leads in the app, or outside it for papers. */
export function entityLink(
  uri: string,
): { href: string; external: boolean } | null {
  const t = parseUri(uri);
  if (!t) return null;
  const base = (PAGE_SEGMENT as Partial<Record<CollectionName, string>>)[
    t.collection
  ];
  if (base) return { href: `/${base}/${t.rkey}`, external: false };
  if (t.collection === "paper") {
    const url = papersById.get(t.rkey)?.url;
    return url ? { href: url, external: true } : null;
  }
  return null;
}

/** A page that mentions an entity in its text. */
export type Mention = {
  kind: EntityKind | "questions";
  id: string;
  title: string;
  href: string;
};

const KIND_OF: Partial<Record<CollectionName, EntityKind>> = {
  person: "person",
  theory: "theory",
  project: "project",
  organization: "lab",
  question: "question",
  argument: "argument",
};

/** The page a record's text appears on. */
function pageOf(
  collection: CollectionName,
  rkey: string,
  value: unknown,
): Mention | null {
  const kind = KIND_OF[collection];
  if (kind) {
    const link = entityLink(`at://${REPO_DID}/${NS}.${collection}/${rkey}`);
    const v = value as { name?: string; title?: string };
    return link
      ? { kind, id: rkey, title: v.name ?? v.title ?? rkey, href: link.href }
      : null;
  }
  // A membership note shows on its project or lab page.
  if (collection === "membership") {
    const subject = parseUri((value as { subject: string }).subject);
    const rec =
      subject && recordByUri.get((value as { subject: string }).subject);
    return subject && rec
      ? pageOf(subject.collection, subject.rkey, rec.value)
      : null;
  }
  if (collection === "prediction") {
    const uri = (value as { argument: string }).argument;
    const t = parseUri(uri);
    const rec = recordByUri.get(uri);
    return t && rec ? pageOf(t.collection, t.rkey, rec.value) : null;
  }
  if (collection === "operation")
    return {
      kind: "questions",
      id: rkey,
      title: "Questions & arguments",
      href: "/questions",
    };
  return null;
}

function* richTexts(v: unknown): Generator<RichText> {
  if (!v || typeof v !== "object") return;
  if (Array.isArray(v)) {
    for (const x of v) yield* richTexts(x);
    return;
  }
  const o = v as Record<string, unknown>;
  if (
    typeof o.text === "string" &&
    Object.keys(o).every((k) => k === "text" || k === "facets")
  ) {
    yield o as RichText;
    return;
  }
  for (const x of Object.values(o)) yield* richTexts(x);
}

const mentions = new Map<string, Mention[]>();
for (const r of repo) {
  const collection = r.collection.slice(NS.length + 1) as CollectionName;
  const page = pageOf(collection, r.rkey, r.value);
  if (!page) continue;
  for (const rt of richTexts(r.value))
    for (const f of rt.facets ?? [])
      for (const x of f.features) {
        if (!x.$type.endsWith("#entity")) continue;
        const target = parseUri(x.uri);
        if (!target) continue;
        const key = `${target.collection}/${target.rkey}`;
        if (page.href === entityLink(x.uri)?.href) continue; // the page itself
        const list = mentions.get(key) ?? [];
        if (!list.some((m) => m.href === page.href)) list.push(page);
        mentions.set(key, list);
      }
}

/** Pages whose text mentions the entity, excluding its own page. */
export function mentionsOf(collection: CollectionName, id: string): Mention[] {
  return mentions.get(`${collection}/${id}`) ?? [];
}

// ---- exports & lookups ---------------------------------------------------

const surname = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1] ?? name;
};

export const peopleList: Person[] = [...people.values()].sort((a, b) =>
  surname(a.name).localeCompare(surname(b.name)),
);

const index = <T extends { id: string }>(xs: T[]) =>
  new Map(xs.map((x) => [x.id, x]));
export const byId = {
  person: people,
  project: index(projects),
  lab: index(labs),
  theory: index(theories),
  question: questionById,
  argument: argumentById,
};
