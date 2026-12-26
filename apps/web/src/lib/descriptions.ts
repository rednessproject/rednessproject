// Search descriptions for record pages: the record's own text where it has
// some, else a sentence built from its other fields.
import {
  type Argument,
  byId,
  type LabNode,
  type Person,
  type ProjectNode,
  type Question,
  type Theory,
} from "../data/graph";

const joined = (parts: (string | null)[], separator = ", ") =>
  parts.filter(Boolean).join(separator);

/** Short notes such as "Former postdoc in the Mudrik lab." don't say who. */
const withName = (name: string, text: string) =>
  text.includes(name) ? text : `${name}: ${text}`;

export function theoryDescription(t: Theory) {
  if (t.summary) return t.summary.text;
  const proponents = t.proponents.map((a) => a.name).join(", ");
  return joined(
    [
      `${joined([t.name, t.category, t.subcategory])}.`,
      proponents && `Proponents: ${proponents}.`,
      "Key papers and related work in consciousness research.",
    ],
    " ",
  );
}

export function personDescription(p: Person) {
  if (p.bio) return withName(p.name, p.bio.text);
  const theories = p.theories.flatMap((id) => byId.theory.get(id)?.name ?? []);
  const affiliations = [...new Set(p.affiliations.map((a) => a.name))];
  return joined(
    [
      `${joined([p.name, p.title, p.institution])}.`,
      theories.length ? `Theories: ${theories.join(", ")}.` : null,
      affiliations.length ? `Affiliations: ${affiliations.join(", ")}.` : null,
      "Papers and links in consciousness research.",
    ],
    " ",
  );
}

export function projectDescription(p: ProjectNode) {
  return (
    p.description?.text ??
    `${joined([p.name, p.fullName])}. Members, timeline and papers of this consciousness research project.`
  );
}

export function labDescription(l: LabNode) {
  if (l.description) return withName(l.name, l.description.text);
  return `${joined([l.name, l.institution, l.location])}. Members and related projects in consciousness research.`;
}

export function questionDescription(q: Question) {
  return `${q.question.text} ${q.arguments.length} thought experiments, arguments and empirical paradigms that bear on it.`;
}

export function argumentDescription(a: Argument) {
  return joined(
    [`${a.name}: ${a.investigates.text}`, a.scenario?.text ?? null],
    " ",
  );
}
