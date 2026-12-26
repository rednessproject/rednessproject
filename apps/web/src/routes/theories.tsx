import { BookOpen, Library } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { Link, useParams } from "react-router";

import {
  ENTITY_ICON,
  PAPER_ICON,
  theoryCategoryIcon,
} from "../components/icons";
import { RichText } from "../components/RichText";
import {
  Chip,
  Dl,
  Empty,
  ExternalLink,
  MentionedIn,
  NotFound,
  PageHeader,
  PaperList,
  PersonLink,
  PersonName,
  Section,
} from "../components/ui";
import {
  byId,
  projectsForTheory,
  properTheories,
  theories,
  theoryCategories,
  THEORY_CATEGORIES,
  type Theory,
} from "../data/graph";
import { theoryDescription } from "../lib/descriptions";
import { usePrerenderedSearchParams } from "../lib/searchParams";

/** Headings that filter the list: they look like headings until hovered. */
const HEADING_LINK = "hover:text-red-700 dark:hover:text-red-400";

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Subcategories in Landscape of Consciousness order, from the category records.
const SUBCATEGORY_ORDER = theoryCategories.flatMap((c) =>
  c.subcategories.map((s) => s.name),
);

const orderOf = (list: string[], key: string) => {
  const i = list.indexOf(key);
  return i === -1 ? list.length : i;
};

type Group = {
  key: string;
  title: string;
  /** The overview whose summary introduces the group. */
  intro?: Theory;
  /** Other overviews and topic sections, shown as links. */
  background: Theory[];
  items: Theory[];
};

function buildGroup(key: string, title: string, entries: Theory[]): Group {
  const overviews = entries.filter((t) => t.kind === "overview");
  const intro = overviews.find((t) => /overview/i.test(t.name)) ?? overviews[0];
  return {
    key,
    title,
    intro,
    background: entries.filter((t) => t.kind !== "theory" && t !== intro),
    items: entries.filter((t) => t.kind === "theory"),
  };
}

type Category = Group & { subgroups: Group[] };

function buildCategories(list: Theory[]): Category[] {
  const byCat = new Map<string, Theory[]>();
  for (const t of list) {
    const c = t.category ?? "Uncategorised";
    byCat.set(c, [...(byCat.get(c) ?? []), t]);
  }
  return [...byCat.entries()]
    .sort(
      (a, b) =>
        orderOf(THEORY_CATEGORIES, a[0]) - orderOf(THEORY_CATEGORIES, b[0]) ||
        a[0].localeCompare(b[0]),
    )
    .map(([cat, entries]) => {
      const bySub = new Map<string, Theory[]>();
      for (const t of entries)
        if (t.subcategory)
          bySub.set(t.subcategory, [...(bySub.get(t.subcategory) ?? []), t]);
      const subgroups = [...bySub.entries()]
        .sort(
          (a, b) =>
            orderOf(SUBCATEGORY_ORDER, a[0]) -
              orderOf(SUBCATEGORY_ORDER, b[0]) || a[0].localeCompare(b[0]),
        )
        .map(([sub, es]) => buildGroup(slug(`${cat}-${sub}`), sub, es));
      // A category intro is the overview named after the category, wherever
      // it sits ("Materialism/Philosophical—Overview").
      const catIntro = entries.find(
        (t) => t.kind === "overview" && t.name.startsWith(cat),
      );
      const top = buildGroup(
        slug(cat),
        cat,
        entries.filter((t) => !t.subcategory || t === catIntro),
      );
      if (catIntro) {
        top.intro = catIntro;
        top.background = top.background.filter((t) => t !== catIntro);
        for (const g of subgroups) {
          if (g.intro === catIntro) g.intro = undefined;
          g.background = g.background.filter((t) => t !== catIntro);
        }
      }
      return { ...top, subgroups };
    });
}

const countOf = (c: Category) =>
  c.items.length + c.subgroups.reduce((n, g) => n + g.items.length, 0);

/** Link to the theory list narrowed to a category, and optionally a subcategory. */
export function theoriesHref(category: string, subcategory?: string | null) {
  const params = new URLSearchParams({ category: slug(category) });
  if (subcategory) params.set("sub", slug(subcategory));
  return `/theories?${params}`;
}

const pillCls =
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs";
export const pillIdle = `${pillCls} border-zinc-200 text-zinc-700 hover:border-red-400 hover:text-red-700 dark:border-zinc-800 dark:text-zinc-300 dark:hover:text-red-400`;
export const pillActive = `${pillCls} border-red-400 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-400`;

export function TheoryList() {
  const [filter, setFilter] = useState("");
  const [params] = usePrerenderedSearchParams();
  const catParam = params.get("category");
  const subParam = params.get("sub");

  const all = useMemo(() => buildCategories(theories), []);
  const matching = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return all;
    return buildCategories(
      theories.filter((t) =>
        `${t.name} ${t.abbreviation ?? ""} ${t.proponents.map((a) => a.name).join(" ")}`
          .toLowerCase()
          .includes(f),
      ),
    );
  }, [all, filter]);
  const filtering = !!filter.trim();

  const selected = catParam ? all.find((c) => c.key === catParam) : undefined;
  const selectedSub = selected?.subgroups.find(
    (g) => slug(g.title) === subParam,
  );
  const categories = selected
    ? matching
        .filter((c) => c.key === selected.key)
        .map((c) =>
          selectedSub
            ? {
                ...c,
                intro: undefined,
                background: [],
                items: [],
                subgroups: c.subgroups.filter(
                  (g) => g.title === selectedSub.title,
                ),
              }
            : c,
        )
    : matching;

  return (
    <>
      <PageHeader
        icon={ENTITY_ICON.theory}
        title="Theories"
        description={`${properTheories.length} theories of consciousness, from physicalist to nonphysicalist, with their proponents, key papers and the projects that test them.`}
        subtitle={`${properTheories.length} theories of consciousness in ${all.length} Landscape of Consciousness categories, ordered from physicalist to nonphysicalist.`}
      >
        <FilterInput
          value={filter}
          onChange={setFilter}
          placeholder="Filter by name or proponent"
        />
        <nav className="mt-5 flex flex-wrap gap-2" aria-label="Categories">
          <Link to="/theories" className={selected ? pillIdle : pillActive}>
            All
          </Link>
          {matching.map((c) => {
            const Icon = theoryCategoryIcon(c.title);
            const active = c.key === selected?.key;
            return (
              <Link
                key={c.key}
                to={theoriesHref(c.title)}
                className={active ? pillActive : pillIdle}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={12} aria-hidden />
                {c.title}
                <span className="opacity-60">{countOf(c)}</span>
              </Link>
            );
          })}
        </nav>
        {selected && selected.subgroups.length > 0 && (
          <nav
            className="mt-2 flex flex-wrap gap-2"
            aria-label={`${selected.title} subcategories`}
          >
            {selected.subgroups.map((g) => {
              const active = g.title === selectedSub?.title;
              return (
                <Link
                  key={g.key}
                  to={
                    active
                      ? theoriesHref(selected.title)
                      : theoriesHref(selected.title, g.title)
                  }
                  className={active ? pillActive : pillIdle}
                  aria-current={active ? "page" : undefined}
                >
                  {g.title}
                  <span className="opacity-60">{g.items.length}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </PageHeader>

      {categories.map((c) => {
        const Icon = theoryCategoryIcon(c.title);
        return (
          <section key={c.key} id={c.key} className="mb-14 scroll-mt-20">
            <h2 className="flex items-center gap-2.5 border-b border-zinc-200 pb-2 text-xl font-semibold tracking-tight dark:border-zinc-800">
              <Icon size={20} className="text-red-600" aria-hidden />
              <Link to={theoriesHref(c.title)} className={HEADING_LINK}>
                {c.title}
              </Link>
              <span className="text-sm font-normal text-zinc-400">
                {countOf(c)}
              </span>
            </h2>
            <GroupBody group={c} filtering={filtering} />
            {c.subgroups.map((g) => (
              <div key={g.key} id={g.key} className="mt-8 scroll-mt-20">
                <h3 className="flex items-baseline gap-2 text-sm font-semibold tracking-wider text-zinc-500 uppercase">
                  <Link
                    to={theoriesHref(c.title, g.title)}
                    className={HEADING_LINK}
                  >
                    {g.title}
                  </Link>
                  <span className="font-normal text-zinc-400">
                    {g.items.length}
                  </span>
                </h3>
                <GroupBody group={g} filtering={filtering} />
              </div>
            ))}
          </section>
        );
      })}
      {!categories.length && <Empty>No theories match.</Empty>}
    </>
  );
}

function GroupBody({ group, filtering }: { group: Group; filtering: boolean }) {
  const { intro, background, items } = group;
  if (!intro && !background.length && !items.length) return null;
  return (
    <div className="mt-3">
      {intro?.summary && !filtering && (
        <p className="mb-3 max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
          <span className="line-clamp-3">
            <RichText value={intro.summary} />
          </span>
        </p>
      )}
      {(intro || background.length > 0) && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {intro && (
            <Chip to={`/theories/${intro.id}`} icon={BookOpen}>
              Overview
            </Chip>
          )}
          {background.map((t) => (
            <Chip
              key={t.id}
              to={`/theories/${t.id}`}
              icon={t.kind === "overview" ? BookOpen : Library}
            >
              {t.name}
            </Chip>
          ))}
        </div>
      )}
      {items.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((t) => (
            <TheoryCard key={t.id} t={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

const MAX_CARD_PROPONENTS = 3;

function TheoryCard({ t }: { t: Theory }) {
  return (
    <li>
      <Link
        to={`/theories/${t.id}`}
        className="group flex h-full flex-col rounded-lg border border-zinc-200 p-3 transition-colors hover:border-red-300 hover:bg-red-50/40 dark:border-zinc-800 dark:hover:border-red-900 dark:hover:bg-red-950/20"
      >
        <span className="text-sm leading-snug font-medium group-hover:text-red-700 dark:group-hover:text-red-400">
          {t.name}
        </span>
        {!!t.proponents.length && (
          <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500">
            {t.proponents.slice(0, MAX_CARD_PROPONENTS).map((a) => (
              <PersonName key={a.id ?? a.name} agent={a} />
            ))}
            {t.proponents.length > MAX_CARD_PROPONENTS && (
              <span>+{t.proponents.length - MAX_CARD_PROPONENTS}</span>
            )}
          </span>
        )}
        {t.summary && (
          <span className="mt-2 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
            <RichText value={t.summary} plain />
          </span>
        )}
      </Link>
    </li>
  );
}

export function TheoryPage() {
  const { id = "" } = useParams();
  const t = byId.theory.get(id);
  if (!t) return <NotFound what="Theory" />;
  const tested = projectsForTheory(t.id);
  // An overview introduces its subcategory, or its whole category when it is
  // named after it ("Materialism/Philosophical—Overview").
  const wholeCategory = !!t.category && t.name.startsWith(t.category);
  const covers =
    t.kind === "overview"
      ? properTheories.filter(
          (x) =>
            x.category === t.category &&
            (wholeCategory || x.subcategory === t.subcategory),
        )
      : [];
  const kindLabel =
    t.kind === "overview" ? "Overview" : t.kind === "topic" ? "Topic" : null;
  return (
    <>
      <PageHeader
        icon={theoryCategoryIcon(t.category)}
        eyebrow={
          t.category ? (
            <>
              {(
                [
                  [t.category, theoriesHref(t.category)],
                  ...(t.subcategory
                    ? [[t.subcategory, theoriesHref(t.category, t.subcategory)]]
                    : []),
                ] as [string, string][]
              ).map(([label, href], i) => (
                <Fragment key={href}>
                  {i > 0 && <span aria-hidden>›</span>}
                  <Link to={href} className="hover:underline">
                    {label}
                  </Link>
                </Fragment>
              ))}
              {kindLabel && (
                <>
                  <span aria-hidden>›</span>
                  {kindLabel}
                </>
              )}
            </>
          ) : (
            "Theory"
          )
        }
        title={t.name}
        description={theoryDescription(t)}
        subtitle={t.summary ? <RichText value={t.summary} /> : undefined}
      />
      <Dl
        items={[
          [
            "Proponents",
            t.proponents.length ? (
              <span className="flex flex-wrap gap-x-4 gap-y-2">
                {t.proponents.map((a) => (
                  <PersonLink
                    key={a.id ?? a.name}
                    id={a.id}
                    fallback={a.name}
                  />
                ))}
              </span>
            ) : null,
          ],
          [
            "Tested in",
            tested.length ? (
              <span className="flex flex-wrap gap-2">
                {tested.map((p) => (
                  <Chip
                    key={p.id}
                    to={`/projects/${p.id}`}
                    icon={ENTITY_ICON.project}
                  >
                    {p.name}
                  </Chip>
                ))}
              </span>
            ) : null,
          ],
          [
            "Sources",
            t.sources.length ? (
              <span className="flex flex-wrap gap-x-3">
                {t.sources.map((s) => (
                  <ExternalLink key={s} href={s} />
                ))}
              </span>
            ) : null,
          ],
        ]}
      />
      {covers.length > 0 && (
        <Section
          icon={ENTITY_ICON.theory}
          title="Theories in this section"
          count={covers.length}
        >
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {covers.map((x) => (
              <TheoryCard key={x.id} t={x} />
            ))}
          </ul>
        </Section>
      )}
      {!!t.keyPapers.length && (
        <Section
          icon={PAPER_ICON}
          title="Key papers"
          count={t.keyPapers.length}
        >
          <PaperList papers={t.keyPapers} />
        </Section>
      )}
      <MentionedIn collection="theory" id={t.id} />
    </>
  );
}

export function FilterInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="mt-4 h-9 w-full max-w-sm rounded-md border border-zinc-200 bg-transparent px-3 text-sm outline-none focus:border-red-400 dark:border-zinc-800"
    />
  );
}
