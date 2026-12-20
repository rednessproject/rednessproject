import Fuse, { type RangeTuple } from "fuse.js";

import {
  type EntityKind,
  labs,
  peopleList,
  projects,
  args,
  questions,
  theories,
} from "../data/graph";

export type { EntityKind };

export type SearchItem = {
  kind: EntityKind;
  id: string;
  title: string;
  subtitle: string;
  /** Theory proponents, shown with avatars under the title. */
  authors?: string[];
  /** Person ids of `authors`, null for names without a page. */
  authorIds?: (string | null)[];
  href: string;
  /** Extra text matched with lower weight. */
  keywords: string;
};

export const KIND_LABEL: Record<EntityKind, string> = {
  theory: "Theories",
  person: "People",
  project: "Projects",
  lab: "Labs & organizations",
  question: "Questions",
  argument: "Arguments & experiments",
};

// Named entities outrank theories that merely mention a name ("Chalmers's Panpsychism").
const KIND_BOOST: Record<EntityKind, number> = {
  person: 1.5,
  project: 1.5,
  lab: 1.3,
  theory: 1,
  question: 1.2,
  argument: 1,
};

// Order of groups in the palette.
export const KIND_ORDER: EntityKind[] = [
  "theory",
  "person",
  "project",
  "lab",
  "question",
  "argument",
];

const questionTitle = new Map(questions.map((q) => [q.id, q.title]));

export const searchItems: SearchItem[] = [
  ...theories.map((t) => ({
    kind: "theory" as const,
    id: t.id,
    title: t.name,
    subtitle: [
      t.category,
      t.subcategory,
      t.kind === "overview" ? "Overview" : t.kind === "topic" ? "Topic" : null,
    ]
      .filter(Boolean)
      .join(" › "),
    authors:
      t.kind === "overview" ? undefined : t.proponents.map((a) => a.name),
    authorIds:
      t.kind === "overview" ? undefined : t.proponents.map((a) => a.id),
    href: `/theories/${t.id}`,
    keywords: t.abbreviation ?? "",
  })),
  ...peopleList.map((p) => ({
    kind: "person" as const,
    id: p.id,
    title: p.name,
    subtitle: [p.title, p.institution].filter(Boolean).join(", "),
    href: `/people/${p.id}`,
    keywords: p.affiliations.map((a) => a.name).join(" "),
  })),
  ...projects.map((p) => ({
    kind: "project" as const,
    id: p.id,
    title: p.name,
    subtitle: p.fullName ?? p.program?.text ?? "",
    href: `/projects/${p.id}`,
    keywords: [p.fullName, p.funding?.text].filter(Boolean).join(" "),
  })),
  ...labs.map((l) => ({
    kind: "lab" as const,
    id: l.id,
    title: l.name,
    subtitle: [l.institution, l.location].filter(Boolean).join(", "),
    href: `/labs/${l.id}`,
    keywords: [l.kind, l.institution].filter(Boolean).join(" "),
  })),
  ...questions.map((q) => ({
    kind: "question" as const,
    id: q.id,
    title: q.title,
    subtitle: q.question.text,
    href: `/questions/${q.id}`,
    keywords: "",
  })),
  ...args.map((a) => ({
    kind: "argument" as const,
    id: a.id,
    title: a.name,
    subtitle: [a.origin?.text, questionTitle.get(a.questions[0]?.id ?? "")]
      .filter(Boolean)
      .join(" · "),
    href: `/arguments/${a.id}`,
    keywords: a.origin?.text ?? "",
  })),
];

const index = new Fuse(searchItems, {
  keys: [
    { name: "title", weight: 3 },
    { name: "subtitle", weight: 1 },
    // Low, so a theory listing Chalmers as proponent doesn't outrank
    // David Chalmers himself.
    { name: "authors", weight: 0.3 },
    { name: "keywords", weight: 0.3 },
  ],
  // Each word is fuzzy-matched on its own, and every word must match.
  useTokenSearch: true,
  tokenMatch: "all",
  // Apostrophes are dropped so "marys room" matches "Mary's Room".
  tokenize: (text) => text.replace(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [],
  ignoreDiacritics: true,
  ignoreLocation: true,
  includeScore: true,
  includeMatches: true,
  threshold: 0.35,
});

/** Matched character ranges, start and end inclusive. */
export type MatchRanges = ReadonlyArray<RangeTuple>;

export type SearchHit = SearchItem & {
  /** Where the query matched in the displayed fields. */
  matches: {
    title?: MatchRanges;
    subtitle?: MatchRanges;
    /** Indexed like `authors`. */
    authors?: Array<MatchRanges | undefined>;
  };
};

/**
 * Joins ranges in the same word, so fuzzy matches ("chalmrs" in "Chalmers")
 * and skipped apostrophes ("marys" in "Mary's") highlight without gaps.
 */
function closeGaps(
  text: string,
  ranges?: MatchRanges,
): MatchRanges | undefined {
  if (!ranges?.length) return undefined;
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const out: RangeTuple[] = [[...sorted[0]!]];
  for (const [start, end] of sorted.slice(1)) {
    const last = out[out.length - 1]!;
    if (!/\s/.test(text.slice(last[1] + 1, start))) {
      last[1] = Math.max(last[1], end);
    } else {
      out.push([start, end]);
    }
  }
  return out;
}

export function search(query: string, limitPerKind = 6): SearchHit[] {
  if (!query.trim()) return [];
  // Fuse scores run from 0 (exact) to 1; the kind boost lowers them.
  const hits = index
    .search(query)
    .map(({ item, score = 1, matches = [] }) => ({
      hit: {
        ...item,
        matches: {
          title: closeGaps(
            item.title,
            matches.find((m) => m.key === "title")?.indices,
          ),
          subtitle: closeGaps(
            item.subtitle,
            matches.find((m) => m.key === "subtitle")?.indices,
          ),
          // One entry per author; Fuse reports which one matched as refIndex.
          authors: item.authors?.map((name, i) =>
            closeGaps(
              name,
              matches.find((m) => m.key === "authors" && m.refIndex === i)
                ?.indices,
            ),
          ),
        },
      },
      score: score / KIND_BOOST[item.kind],
    }))
    .sort((a, b) => a.score - b.score);
  const perKind = new Map<EntityKind, number>();
  const out: SearchHit[] = [];
  for (const { hit } of hits) {
    const n = perKind.get(hit.kind) ?? 0;
    if (n >= limitPerKind) continue;
    perKind.set(hit.kind, n + 1);
    out.push(hit);
  }
  // Group by kind, keeping groups in order of their best hit.
  const groupRank = new Map<EntityKind, number>();
  out.forEach((it, i) => {
    if (!groupRank.has(it.kind)) groupRank.set(it.kind, i);
  });
  return out.sort((a, b) => groupRank.get(a.kind)! - groupRank.get(b.kind)!);
}
