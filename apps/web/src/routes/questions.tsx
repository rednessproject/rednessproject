import {
  ArrowLeftRight,
  BookOpen,
  Info,
  MessageSquareReply,
  Scale,
  SlidersHorizontal,
} from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router";

import {
  argumentIcon,
  ENTITY_ICON,
  PAPER_ICON,
  questionIcon,
} from "../components/icons";
import { RichText } from "../components/RichText";
import {
  Chip,
  Dl,
  Empty,
  MentionedIn,
  NotFound,
  PageHeader,
  PaperList,
  PersonLink,
  Section,
} from "../components/ui";
import {
  type Argument,
  args,
  byId,
  operations,
  predictions,
  type QuestionLink,
  questions,
} from "../data/graph";
import type {
  ArgumentKind,
  QuestionRole,
  Relation,
  Verdict,
} from "../data/lexicon";
import { argumentDescription, questionDescription } from "../lib/descriptions";
import { LINK } from "../lib/link";
import { usePrerenderedSearchParams } from "../lib/searchParams";
import { FilterInput, pillActive, pillIdle } from "./theories";

const ROLE_LABEL: Record<QuestionRole, string> = {
  poses: "raises",
  argues: "argues",
  tests: "tests",
};

const ROLE_SECTION: Record<QuestionRole, string> = {
  poses: "Cases that raise it",
  argues: "Arguments for an answer",
  tests: "Empirical evidence",
};

const ROLE_ORDER: QuestionRole[] = ["poses", "argues", "tests"];

const RELATION_OUT: Record<Relation, string> = {
  "reply-to": "Reply to",
  "variant-of": "Variant of",
  tests: "Tests",
};

const RELATION_IN: Record<Relation, string> = {
  "reply-to": "Replies",
  "variant-of": "Variants",
  tests: "Tested by",
};

const KIND_LABEL: Record<ArgumentKind, string> = {
  "thought-experiment": "Thought experiment",
  argument: "Argument",
  experiment: "Empirical paradigm",
};

type KindFilter = "all" | "thought" | "argument" | "experiment";

const KIND_FILTERS: { key: KindFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "thought", label: "Thought experiments" },
  { key: "argument", label: "Arguments" },
  { key: "experiment", label: "Empirical paradigms" },
];

const FILTER_KIND: Record<Exclude<KindFilter, "all">, ArgumentKind> = {
  thought: "thought-experiment",
  argument: "argument",
  experiment: "experiment",
};

function RoleTag({ role }: { role: QuestionRole }) {
  return (
    <span className="ml-2 rounded bg-zinc-100 px-1.5 py-0.5 align-middle text-[11px] text-zinc-500 dark:bg-zinc-900">
      {ROLE_LABEL[role]}
    </span>
  );
}

function ArgumentName({ a }: { a: Argument }) {
  return (
    <Link to={`/arguments/${a.id}`} className={`font-medium ${LINK}`}>
      {a.name}
    </Link>
  );
}

function ArgumentRow({ a, role }: { a: Argument; role?: QuestionRole }) {
  return (
    <li className="text-sm">
      <ArgumentName a={a} />
      {a.origin && (
        <span className="text-zinc-500">
          {" "}
          · <RichText value={a.origin} />
        </span>
      )}
      {role && <RoleTag role={role} />}
      <p className="text-zinc-600 dark:text-zinc-400">
        <RichText value={a.investigates} />
      </p>
    </li>
  );
}

export function QuestionList() {
  const [q, setQ] = useState("");
  const [params, setParams] = usePrerenderedSearchParams();
  const kind = (params.get("kind") as KindFilter | null) ?? "all";
  const op = params.get("op");
  const operation = op ? operations.find((o) => o.id === op) : undefined;

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const visible = useMemo(() => {
    const f = q.toLowerCase();
    return new Set(
      args
        .filter(
          (a) =>
            (kind === "all" || a.kind === FILTER_KIND[kind]) &&
            (!operation || a.operations.includes(operation.id)) &&
            (!f ||
              `${a.name} ${a.origin?.text ?? ""} ${a.investigates.text}`
                .toLowerCase()
                .includes(f)),
        )
        .map((a) => a.id),
    );
  }, [q, kind, operation]);

  const filtered = !!q || kind !== "all" || !!operation;

  return (
    <>
      <PageHeader
        icon={ENTITY_ICON.question}
        title="Questions & arguments"
        description={`${questions.length} open questions about consciousness and the ${args.length} thought experiments, arguments and empirical paradigms that bear on them.`}
        subtitle={`${questions.length} open questions and the ${args.length} thought experiments, arguments and empirical paradigms that bear on them. An argument appears under every question it bears on.`}
      >
        <div className="flex flex-wrap items-end gap-4">
          <FilterInput
            value={q}
            onChange={setQ}
            placeholder="Filter by name, author or topic"
          />
        </div>
        <nav className="mt-5 flex flex-wrap gap-2" aria-label="Kind">
          {KIND_FILTERS.map((k) => (
            <button
              key={k.key}
              type="button"
              onClick={() => setParam("kind", k.key === "all" ? null : k.key)}
              className={kind === k.key ? pillActive : pillIdle}
              aria-pressed={kind === k.key}
            >
              {k.label}
            </button>
          ))}
          {operation && (
            <button
              type="button"
              onClick={() => setParam("op", null)}
              className={pillActive}
              title="Clear the operation filter"
            >
              <SlidersHorizontal size={12} aria-hidden />
              {operation.name} ×
            </button>
          )}
        </nav>
      </PageHeader>

      {questions.map((question) => {
        const items = question.arguments.filter((l) => visible.has(l.id));
        if (!items.length) return null;
        return (
          <Section
            key={question.id}
            icon={questionIcon(question.id)}
            title={`${question.n}. ${question.title}`}
            count={items.length}
          >
            <p className="-mt-1 mb-3 text-sm text-zinc-500 italic">
              <Link to={`/questions/${question.id}`} className={LINK}>
                <RichText value={question.question} plain />
              </Link>
            </p>
            <ul className="space-y-2">
              {sortLinks(items).map((l) => (
                <ArgumentRow
                  key={l.id}
                  a={byId.argument.get(l.id)!}
                  role={l.role}
                />
              ))}
            </ul>
          </Section>
        );
      })}
      {!visible.size && <Empty>Nothing matches.</Empty>}

      {!filtered && (
        <Section
          icon={SlidersHorizontal}
          title="Underlying operations"
          count={operations.length}
        >
          <p className="mb-3 text-sm text-zinc-500">
            What each thought experiment keeps invariant and what it changes.
            Pick one to list the arguments that use it.
          </p>
          <table className="w-full text-left text-sm">
            <tbody>
              {operations.map((o) => (
                <tr
                  key={o.id}
                  className="border-t border-zinc-100 align-top dark:border-zinc-900"
                >
                  <td className="py-1.5 pr-4 font-medium">
                    <button
                      type="button"
                      onClick={() => setParam("op", o.id)}
                      className={`text-left ${LINK}`}
                    >
                      {o.name}
                    </button>
                  </td>
                  <td className="py-1.5 pr-4 text-zinc-600 dark:text-zinc-400">
                    <RichText value={o.manipulates} />
                  </td>
                  <td className="py-1.5 text-zinc-500">
                    {o.arguments.slice(0, 3).map((id, i) => (
                      <Fragment key={id}>
                        {i > 0 && ", "}
                        <Link to={`/arguments/${id}`} className={LINK}>
                          {byId.argument.get(id)?.name}
                        </Link>
                      </Fragment>
                    ))}
                    {o.arguments.length > 3 && (
                      <span> and {o.arguments.length - 3} more</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
    </>
  );
}

/** Foundational first, then by name. */
function sortLinks(links: QuestionLink[]) {
  return [...links].sort((x, y) => {
    const a = byId.argument.get(x.id)!;
    const b = byId.argument.get(y.id)!;
    return (
      Number(b.foundational) - Number(a.foundational) ||
      a.name.localeCompare(b.name)
    );
  });
}

export function QuestionPage() {
  const { id = "" } = useParams();
  const question = byId.question.get(id);
  // Argument pages used to live under /questions.
  if (!question && byId.argument.has(id))
    return <Navigate to={`/arguments/${id}`} replace />;
  if (!question) return <NotFound what="Question" />;

  return (
    <>
      <PageHeader
        icon={questionIcon(question.id)}
        eyebrow="Question"
        title={question.title}
        description={questionDescription(question)}
        subtitle={<RichText value={question.question} />}
      />
      {ROLE_ORDER.map((role) => {
        const links = sortLinks(
          question.arguments.filter((l) => l.role === role),
        );
        if (!links.length) return null;
        return (
          <Section
            key={role}
            icon={
              role === "tests"
                ? argumentIcon({ kind: "experiment", questions: [] })
                : ENTITY_ICON.argument
            }
            title={ROLE_SECTION[role]}
            count={links.length}
          >
            <ul className="space-y-3">
              {links.map((l) => {
                const a = byId.argument.get(l.id)!;
                return (
                  <li key={l.id} className="text-sm">
                    <ArgumentName a={a} />
                    {a.origin && (
                      <span className="text-zinc-500">
                        {" "}
                        · <RichText value={a.origin} />
                      </span>
                    )}
                    <p className="text-zinc-600 dark:text-zinc-400">
                      {l.claim ?? <RichText value={a.investigates} />}
                    </p>
                  </li>
                );
              })}
            </ul>
          </Section>
        );
      })}
      {question.notes.length > 0 && (
        <Section icon={Info} title="Context">
          <div className="space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
            {question.notes.map((n, i) => (
              <p key={i}>
                <RichText value={n} />
              </p>
            ))}
          </div>
        </Section>
      )}
      <MentionedIn collection="question" id={question.id} />
    </>
  );
}

const VERDICT: Record<Verdict, { label: string; cls: string }> = {
  conscious: {
    label: "Conscious",
    cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  "not-conscious": {
    label: "Not conscious",
    cls: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  },
  conditional: {
    label: "Conditional",
    cls: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
};

/** Relations grouped by label, as chips. */
function RelationChips({
  items,
  labels,
}: {
  items: { id: string; relation: Relation }[];
  labels: Record<Relation, string>;
}) {
  const groups = new Map<Relation, string[]>();
  for (const r of items)
    groups.set(r.relation, [...(groups.get(r.relation) ?? []), r.id]);
  return (
    <>
      {[...groups].map(([relation, ids]) => (
        <div key={relation} className="mb-2 flex flex-wrap items-center gap-2">
          <span className="w-24 shrink-0 text-xs text-zinc-500">
            {labels[relation]}
          </span>
          {ids.map((id) => {
            const a = byId.argument.get(id);
            return a ? (
              <Chip key={id} to={`/arguments/${id}`} icon={argumentIcon(a)}>
                {a.name}
              </Chip>
            ) : null;
          })}
        </div>
      ))}
    </>
  );
}

export function ArgumentPage() {
  const { id = "" } = useParams();
  const a = byId.argument.get(id);
  if (!a) return <NotFound what="Argument" />;
  const pred = predictions.get(a.id);
  const ops = operations.filter((o) => a.operations.includes(o.id));

  return (
    <>
      <PageHeader
        icon={argumentIcon(a)}
        eyebrow={KIND_LABEL[a.kind]}
        title={a.name}
        pageTitle={a.name}
        description={argumentDescription(a)}
        subtitle={<RichText value={a.investigates} />}
      >
        {a.scenarioLabel && (
          <p className="mt-2 text-xs text-zinc-500">
            This name is a descriptive label used in this catalogue, not a name
            the literature uses.
          </p>
        )}
      </PageHeader>
      <Dl
        items={[
          [
            "Authors",
            a.authors.length ? (
              <span className="flex flex-wrap gap-x-4 gap-y-2">
                {a.authors.map((x) => (
                  <PersonLink key={x} id={x} />
                ))}
              </span>
            ) : null,
          ],
          ["Origin", a.origin ? <RichText value={a.origin} /> : null],
          [
            "Operation",
            ops.length ? (
              <span>
                {ops.map((o, i) => (
                  <Fragment key={o.id}>
                    {i > 0 && ", "}
                    <Link to={`/questions?op=${o.id}`} className={LINK}>
                      {o.name}
                    </Link>
                  </Fragment>
                ))}
              </span>
            ) : null,
          ],
        ]}
      />
      {(a.scenario || a.conclusion) && (
        <Section icon={BookOpen} title="The case">
          <div className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
            {a.scenario && (
              <p>
                <RichText value={a.scenario} />
              </p>
            )}
            {a.conclusion && (
              <p>
                <span className="font-medium">Intended conclusion: </span>
                <RichText value={a.conclusion} />
              </p>
            )}
          </div>
        </Section>
      )}
      <Section
        icon={ENTITY_ICON.question}
        title="Questions it bears on"
        count={a.questions.length}
      >
        <ul className="space-y-2">
          {a.questions.map((l) => {
            const question = byId.question.get(l.id);
            if (!question) return null;
            return (
              <li key={l.id} className="text-sm">
                <Link
                  to={`/questions/${l.id}`}
                  className={`font-medium ${LINK}`}
                >
                  {question.title}
                </Link>
                <RoleTag role={l.role} />
                <p className="text-zinc-600 dark:text-zinc-400">
                  {l.claim ?? <RichText value={question.question} plain />}
                </p>
              </li>
            );
          })}
        </ul>
      </Section>
      {a.responses.length > 0 && (
        <Section
          icon={MessageSquareReply}
          title={a.kind === "experiment" ? "Interpretations" : "Responses"}
          count={a.responses.length}
        >
          <ul className="list-disc space-y-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
            {a.responses.map((r, i) => (
              <li key={i}>
                <RichText value={r} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {pred && (
        <Section icon={Scale} title="Predictions by theory">
          <p className="mb-3 text-sm text-zinc-500">
            Scenario: {pred.scenario}. Illustrative implications of
            representative versions of each position, not a definitive
            classification.
          </p>
          <div className="flex flex-wrap gap-3">
            {pred.verdicts.map((t) => {
              const v = VERDICT[t.verdict];
              return (
                <div
                  key={t.label}
                  className="rounded-lg border border-zinc-200 px-4 py-2 dark:border-zinc-800"
                >
                  <div className="text-xs text-zinc-500">
                    {t.theoryId ? (
                      <Link to={`/theories/${t.theoryId}`} className={LINK}>
                        {t.label}
                      </Link>
                    ) : (
                      t.label
                    )}
                  </div>
                  <span
                    className={`mt-1 inline-block rounded px-2 py-0.5 text-xs font-medium ${v.cls}`}
                  >
                    {v.label}
                  </span>
                </div>
              );
            })}
          </div>
        </Section>
      )}
      {(a.related.length > 0 || a.relatedFrom.length > 0) && (
        <Section icon={ArrowLeftRight} title="Related arguments">
          <RelationChips items={a.related} labels={RELATION_OUT} />
          <RelationChips items={a.relatedFrom} labels={RELATION_IN} />
        </Section>
      )}
      {a.papers.length > 0 && (
        <Section icon={PAPER_ICON} title="Source texts" count={a.papers.length}>
          <PaperList papers={a.papers} />
        </Section>
      )}
      <MentionedIn collection="argument" id={a.id} />
    </>
  );
}
