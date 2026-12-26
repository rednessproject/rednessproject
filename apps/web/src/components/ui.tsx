import { ArrowUpRight, Quote, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  type Agent,
  byId,
  mentionsOf,
  type Paper,
  type TimelineEntry,
} from "../data/graph";
import type { CollectionName } from "../data/lexicon";
import { LINK, LINK_TEXT } from "../lib/link";
import { PageMeta } from "../lib/meta";
import { PageTitle } from "../lib/title";
import { Avatar } from "./Avatar";
import { ENTITY_ICON } from "./icons";
import { RichText } from "./RichText";

export function PageHeader({
  icon: Icon,
  eyebrow,
  title,
  pageTitle,
  description,
  subtitle,
  children,
}: {
  icon?: LucideIcon;
  eyebrow?: ReactNode;
  title: ReactNode;
  /** Tab title, needed when `title` is not plain text. */
  pageTitle?: string;
  /** Search result snippet, not shown on the page. */
  description: string;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-8">
      <PageTitle
        title={pageTitle ?? (typeof title === "string" ? title : undefined)}
      />
      <PageMeta description={description} />
      {eyebrow && (
        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wider text-red-700 uppercase dark:text-red-400">
          {Icon && <Icon size={14} aria-hidden />}
          {eyebrow}
        </p>
      )}
      <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
        {Icon && !eyebrow && (
          <Icon size={28} className="text-red-600" aria-hidden />
        )}
        <span>{title}</span>
      </h1>
      {subtitle && (
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">{subtitle}</p>
      )}
      {children}
    </header>
  );
}

export function Section({
  icon: Icon,
  title,
  count,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 flex items-center gap-2 border-b border-zinc-200 pb-2 text-lg font-semibold dark:border-zinc-800">
        {Icon && (
          <Icon size={18} className="shrink-0 text-zinc-400" aria-hidden />
        )}
        {title}
        {count != null && (
          <span className="text-sm font-normal text-zinc-400">{count}</span>
        )}
      </h2>
      {children}
    </section>
  );
}

export function Chip({
  to,
  icon: Icon,
  children,
}: {
  to?: string;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  const content = (
    <>
      {Icon && <Icon size={12} className="shrink-0" aria-hidden />}
      {children}
    </>
  );
  const cls =
    "inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-0.5 text-xs text-zinc-700 dark:border-zinc-700 dark:text-zinc-300";
  return to ? (
    <Link
      to={to}
      className={`${cls} hover:border-red-400 hover:text-red-700 dark:hover:text-red-400`}
    >
      {content}
    </Link>
  ) : (
    <span className={cls}>{content}</span>
  );
}

/**
 * A person's name with an avatar sized to the text, linked to their page.
 * Names without a person page (`fallback`) are shown faded, with initials.
 */
export function PersonLink({
  id,
  fallback,
}: {
  id: string | null;
  fallback?: string;
}) {
  const p = id ? byId.person.get(id) : undefined;
  if (!p) {
    if (!fallback) return null;
    return (
      <span
        className="inline-flex items-center gap-[0.35em] opacity-50"
        title="No profile"
      >
        <Avatar
          person={{ name: fallback, portrait: null, scholar: null }}
          size="inline"
        />
        {fallback}
      </span>
    );
  }
  return (
    <Link
      to={`/people/${p.id}`}
      className="group inline-flex items-center gap-[0.35em]"
    >
      <Avatar person={p} size="inline" />
      <span className={LINK_TEXT}>{p.name}</span>
    </Link>
  );
}

/**
 * A person's name with an avatar sized to the text, unlinked: for use inside
 * an element that is already a link, such as a card.
 */
export function PersonName({ agent }: { agent: Agent }) {
  const p = agent.id ? byId.person.get(agent.id) : undefined;
  return (
    <span
      className={`inline-flex min-w-0 items-center gap-[0.35em] ${p ? "" : "opacity-50"}`}
    >
      <Avatar
        person={p ?? { name: agent.name, portrait: null, scholar: null }}
        size="inline"
      />
      <span className="truncate">{p?.name ?? agent.name}</span>
    </span>
  );
}

const MAX_AUTHORS = 8;

/** Paper authors as person links; long lists are cut after MAX_AUTHORS. */
function AuthorList({ authors }: { authors: Agent[] }) {
  const shown = authors.filter((a) => !/^et al\.?$/i.test(a.name));
  if (!shown.length) return null;
  const more = shown.length - MAX_AUTHORS;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      {shown.slice(0, MAX_AUTHORS).map((a, i) => (
        <PersonLink key={`${a.name}-${i}`} id={a.id} fallback={a.name} />
      ))}
      {more > 0 && <span>+{more} more</span>}
    </span>
  );
}

export function ExternalLink({
  href,
  children,
}: {
  href: string;
  children?: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {children ?? hostname(href)}
      {/* Marks a link that leaves the site. */}
      <ArrowUpRight
        size={12}
        className="ml-0.5 inline-block align-baseline opacity-60"
        aria-hidden
      />
    </a>
  );
}

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Papers newest first, or in the given order when `keepOrder` is set. */
export function PaperList({
  papers,
  keepOrder = false,
}: {
  papers: Paper[];
  keepOrder?: boolean;
}) {
  const sorted = keepOrder
    ? papers
    : [...papers].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  return (
    <ul className="space-y-3">
      {sorted.map((p) => {
        return (
          <li key={p.id} className="flex items-baseline gap-4 text-sm">
            <div className="min-w-0 flex-1">
              <div className="font-medium">
                {p.url ? (
                  <ExternalLink href={p.url}>{p.title}</ExternalLink>
                ) : (
                  p.title
                )}
              </div>
              <div className="mt-1 text-zinc-600 dark:text-zinc-400">
                <AuthorList authors={p.authors} />
              </div>
              {(p.venue || p.year) && (
                <div className="text-zinc-500">
                  {[p.venue, p.year].filter(Boolean).join(" · ")}
                </div>
              )}
              {p.note && (
                <div className="text-zinc-500">
                  <RichText value={p.note} />
                </div>
              )}
            </div>
            {p.citations != null && (
              <span
                className="shrink-0 text-xs text-zinc-500 tabular-nums"
                title="Citations (OpenAlex)"
              >
                {p.citations.toLocaleString("en")} cited
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Timeline({ events }: { events: TimelineEntry[] }) {
  // Newest first. Dates are ISO prefixes (YYYY, YYYY-MM, YYYY-MM-DD), so string
  // order is date order; a bare year sorts after the dated events within it.
  const sorted = [...events].sort((a, b) =>
    (b.date ?? "").localeCompare(a.date ?? ""),
  );
  return (
    <ol className="relative ml-2 border-l border-zinc-200 dark:border-zinc-800">
      {sorted.map((e, i) => (
        <li key={i} className="mb-4 ml-5">
          <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-red-600" />
          <time className="text-xs font-medium text-zinc-500 tabular-nums">
            {e.date}
          </time>
          <p className="text-sm">
            <RichText value={e.description} />
            {e.source && (
              <>
                {" "}
                <a
                  href={e.source}
                  target="_blank"
                  rel="noreferrer"
                  className={`text-xs text-zinc-500 ${LINK}`}
                >
                  source
                </a>
              </>
            )}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function Dl({ items }: { items: [string, ReactNode][] }) {
  const shown = items.filter(([, v]) => v != null && v !== "" && v !== false);
  if (!shown.length) return null;
  return (
    <dl className="mb-8 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1.5 text-sm">
      {shown.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-zinc-500">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-zinc-500">{children}</p>;
}

export function NotFound({ what }: { what: string }) {
  return (
    <div className="py-20 text-center">
      <PageTitle title={`${what} not found`} />
      <h1 className="text-2xl font-semibold">{what} not found</h1>
      <Link to="/" className={`mt-4 inline-block ${LINK}`}>
        Go home
      </Link>
    </div>
  );
}

/** "2019 – present", or "2019 – ?" for someone who left at an unknown date. */
export function dateRange(
  start?: string | null,
  end?: string | null,
  former = false,
) {
  if (!start && !end) return former ? "former" : null;
  return `${start ?? "?"} – ${end ?? (former ? "?" : "present")}`;
}

const MENTION_ICON = { ...ENTITY_ICON, questions: ENTITY_ICON.question };

/** Pages whose text mentions this record, linked as chips. */
export function MentionedIn({
  collection,
  id,
}: {
  collection: CollectionName;
  id: string;
}) {
  const list = mentionsOf(collection, id);
  if (!list.length) return null;
  return (
    <Section icon={Quote} title="Mentioned in" count={list.length}>
      <div className="flex flex-wrap gap-2">
        {list.map((m) => (
          <Chip key={m.href} to={m.href} icon={MENTION_ICON[m.kind]}>
            {m.title}
          </Chip>
        ))}
      </div>
    </Section>
  );
}
