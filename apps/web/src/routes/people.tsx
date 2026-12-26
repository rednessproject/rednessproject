import { TrendingUp, type LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";

import { Avatar, photoSource } from "../components/Avatar";
import {
  ENTITY_ICON,
  PAPER_ICON,
  theoryCategoryIcon,
} from "../components/icons";
import { RichText } from "../components/RichText";
import {
  Chip,
  Empty,
  MentionedIn,
  NotFound,
  PageHeader,
  PaperList,
  Section,
  dateRange,
} from "../components/ui";
import {
  byId,
  peopleList,
  type Affiliation,
  type Person,
  type Social,
} from "../data/graph";
import { personDescription } from "../lib/descriptions";
import { LINK, LINK_TEXT } from "../lib/link";
import { FilterInput } from "./theories";

type Filter = "all" | "projects" | "arguments";

export function PeopleList() {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const list = useMemo(() => {
    const f = q.toLowerCase();
    return peopleList.filter((p) => {
      if (filter === "projects" && !p.affiliations.length) return false;
      if (filter === "arguments" && !p.arguments.length) return false;
      if (!f) return true;
      return `${p.name} ${p.institution ?? ""} ${p.affiliations.map((a) => a.name).join(" ")}`
        .toLowerCase()
        .includes(f);
    });
  }, [q, filter]);

  return (
    <>
      <PageHeader
        icon={ENTITY_ICON.person}
        title="People"
        description={`${peopleList.length} consciousness researchers and philosophers, with their papers, theories, arguments and affiliations.`}
        subtitle={`${peopleList.length} researchers and philosophers.`}
      >
        <div className="flex flex-wrap items-end gap-3">
          <FilterInput
            value={q}
            onChange={setQ}
            placeholder="Filter by name, institution or project"
          />
          <div className="flex gap-1 text-sm">
            {(["all", "projects", "arguments"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`rounded-md px-3 py-1.5 ${
                  filter === k
                    ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                {k === "all"
                  ? "All"
                  : k === "projects"
                    ? "In projects & labs"
                    : "Authored arguments"}
              </button>
            ))}
          </div>
        </div>
      </PageHeader>
      <ul className="divide-y divide-zinc-100 dark:divide-zinc-900">
        {list.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2"
          >
            <Link
              to={`/people/${p.id}`}
              className="group flex items-center gap-3 font-medium"
            >
              <Avatar person={p} />
              <span className={LINK_TEXT}>{p.name}</span>
            </Link>
            <span className="truncate text-sm text-zinc-500">
              {[p.lifespan, p.institution].filter(Boolean).join(" · ")}
            </span>
            <span className="ml-auto flex flex-wrap gap-1.5">
              {uniqueBy(p.affiliations, (a) => a.id)
                .slice(0, 3)
                .map((a) => (
                  <Chip
                    key={a.id}
                    icon={
                      a.kind === "project"
                        ? ENTITY_ICON.project
                        : ENTITY_ICON.lab
                    }
                  >
                    {a.name}
                  </Chip>
                ))}
              {p.arguments.length > 0 && (
                <Chip icon={ENTITY_ICON.argument}>
                  {p.arguments.length} arguments
                </Chip>
              )}
            </span>
          </li>
        ))}
      </ul>
      {!list.length && <Empty>Nobody matches.</Empty>}
    </>
  );
}

export function PersonPage() {
  const { id = "" } = useParams();
  const p = byId.person.get(id);
  if (!p) return <NotFound what="Person" />;

  const projectAffs = p.affiliations.filter((a) => a.kind === "project");
  const labAffs = p.affiliations.filter((a) => a.kind === "lab");
  const props = p.arguments
    .map((pid) => byId.argument.get(pid))
    .filter((x) => !!x);
  const theories = p.theories
    .map((tid) => byId.theory.get(tid))
    .filter((x) => !!x);

  const image = p.portrait;
  const photo = photoSource(p);

  return (
    <>
      <div className="flex items-start gap-6">
        {/* Commons licences require credit: it is the tooltip and the link. */}
        {photo &&
          (image?.sourcePage ? (
            <a
              href={image.sourcePage}
              target="_blank"
              rel="noreferrer"
              title={`Photo: ${[image.author, image.license].filter(Boolean).join(", ")} (Wikimedia Commons)`}
            >
              <Avatar person={p} size="lg" />
            </a>
          ) : (
            <Avatar person={p} size="lg" />
          ))}
        <div className="min-w-0 flex-1">
          <PageHeader
            icon={ENTITY_ICON.person}
            eyebrow="Person"
            title={p.name}
            description={personDescription(p)}
            subtitle={
              [p.title, p.institution].filter(Boolean).join(" · ") || undefined
            }
          >
            <ProfileLinks person={p} />
          </PageHeader>
        </div>
      </div>
      {p.bio && (
        <p className="mb-6 max-w-3xl">
          <RichText value={p.bio} />
        </p>
      )}
      <Section
        icon={ENTITY_ICON.lab}
        title="Labs & organizations"
        count={labAffs.length}
      >
        {labAffs.length ? (
          <AffiliationTable rows={labAffs} base="/labs" />
        ) : (
          <Empty>No lab memberships recorded.</Empty>
        )}
      </Section>

      {projectAffs.length > 0 && (
        <Section
          icon={ENTITY_ICON.project}
          title="Projects"
          count={projectAffs.length}
        >
          <AffiliationTable rows={projectAffs} base="/projects" />
        </Section>
      )}

      {props.length > 0 && (
        <Section
          icon={ENTITY_ICON.argument}
          title="Arguments"
          count={props.length}
        >
          <ul className="space-y-2">
            {props.map((x) => (
              <li key={x.id} className="text-sm">
                <Link
                  to={`/arguments/${x.id}`}
                  className={`font-medium ${LINK}`}
                >
                  {x.name}
                </Link>
                {x.origin && (
                  <span className="text-zinc-500">
                    {" "}
                    · <RichText value={x.origin} />
                  </span>
                )}
                <p className="text-zinc-600 dark:text-zinc-400">
                  <RichText value={x.investigates} />
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {theories.length > 0 && (
        <Section
          icon={ENTITY_ICON.theory}
          title="Theories"
          count={theories.length}
        >
          <div className="flex flex-wrap gap-2">
            {theories.map((t) => (
              <Chip
                key={t.id}
                to={`/theories/${t.id}`}
                icon={theoryCategoryIcon(t.category)}
              >
                {t.name}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      {!!p.mostCitedPapers.length && (
        <Section
          icon={TrendingUp}
          title="Most cited papers"
          count={p.mostCitedPapers.length}
        >
          <PaperList papers={p.mostCitedPapers} keepOrder />
          <p className="mt-3 text-xs text-zinc-400">
            Ranked by citation count in OpenAlex.
          </p>
        </Section>
      )}

      {(p.keyPapers.length > 0 || !p.mostCitedPapers.length) && (
        <Section
          icon={PAPER_ICON}
          title="Key papers"
          count={p.keyPapers.length}
        >
          {p.keyPapers.length ? (
            <PaperList papers={p.keyPapers} />
          ) : (
            <Empty>No papers recorded yet.</Empty>
          )}
        </Section>
      )}
      <MentionedIn collection="person" id={p.id} />
    </>
  );
}

/** X, Bluesky and Mastodon profiles, labelled with the handle; the icon names the platform. */
function socialLinks(social: Social) {
  const out: ProfileLink[] = [];
  if (social?.x)
    out.push({
      href: `https://x.com/${social.x}`,
      label: `@${social.x}`,
      icon: "/icons/x.png",
    });
  if (social?.bluesky)
    out.push({
      href: `https://bsky.app/profile/${social.bluesky}`,
      // Default handles drop the .bsky.social suffix; custom domains stay whole.
      label: `@${social.bluesky.replace(/\.bsky\.social$/, "")}`,
      icon: "/icons/bluesky.png",
    });
  const masto = social?.mastodon?.match(/^@?([^@]+)@(.+)$/);
  if (masto)
    out.push({
      href: `https://${masto[2]}/@${masto[1]}`,
      label: `@${masto[1]}@${masto[2]}`,
      icon: "/icons/mastodon.png",
    });
  return out;
}

/** ORCID, Google Scholar, Wikipedia, OpenAlex and social links for a person. */
function ProfileLinks({ person }: { person: Person }) {
  const { orcid, website } = person;
  // Without a known Scholar ID, link a Scholar author search the reader can run.
  const scholar = person.scholar
    ? {
        href: `https://scholar.google.com/citations?user=${person.scholar}`,
        label: "Google Scholar",
      }
    : {
        href: `https://scholar.google.com/citations?view_op=search_authors&mauthors=${encodeURIComponent(person.name)}`,
        label: "Search Google Scholar",
      };
  const links: ProfileLink[] = [
    ...(website
      ? [
          {
            href: website,
            label: siteLabel(website),
            // The site's own favicon; Google serves a generic globe if it has none.
            icon: `https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent(website)}`,
          },
        ]
      : []),
    // X, then Bluesky and Mastodon next to it.
    ...socialLinks(person.social),
    { ...scholar, icon: "/icons/google-scholar.ico" },
    ...(orcid
      ? [
          {
            href: `https://orcid.org/${orcid}`,
            label: "ORCID",
            icon: "/icons/orcid.svg",
          },
        ]
      : []),
    ...(person.openalex
      ? [
          {
            href: `https://openalex.org/authors/${person.openalex}`,
            label: "OpenAlex",
            icon: "/icons/openalex.png",
          },
        ]
      : []),
    ...(person.wikipedia
      ? [
          {
            href: person.wikipedia,
            label: "Wikipedia",
            icon: "/icons/wikipedia.png",
          },
        ]
      : []),
  ];
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {links.map(({ href, label, Icon, icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 px-2.5 py-1 text-xs text-zinc-700 hover:border-red-400 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-300 dark:hover:text-red-400"
        >
          {icon ? (
            <img
              src={icon}
              alt=""
              width={13}
              height={13}
              className="h-[13px] w-[13px] rounded-[3px] object-contain"
            />
          ) : (
            Icon && <Icon size={13} aria-hidden />
          )}
          {label}
        </a>
      ))}
    </div>
  );
}

/** A profile button with a Lucide icon, or the site's own favicon from public/icons. */
/** "abstractalgo.com" for https://www.abstractalgo.com/; the URL if unparsable. */
function siteLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

type ProfileLink = {
  href: string;
  label: string;
  Icon?: LucideIcon;
  icon?: string;
};

function AffiliationTable({
  rows,
  base,
}: {
  rows: Affiliation[];
  base: string;
}) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="text-xs text-zinc-500">
        <tr>
          <th className="py-1 pr-4 font-normal">Name</th>
          <th className="py-1 pr-4 font-normal">Role</th>
          <th className="py-1 font-normal">Period</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((a, i) => (
          <tr
            key={i}
            className="border-t border-zinc-100 align-top dark:border-zinc-900"
          >
            <td className="py-1.5 pr-4">
              <Link to={`${base}/${a.id}`} className={`font-medium ${LINK}`}>
                {a.name}
              </Link>
            </td>
            <td className="py-1.5 pr-4">
              {a.role}
              {a.section && (
                <span className="block text-xs text-zinc-500">{a.section}</span>
              )}
            </td>
            <td className="py-1.5 text-zinc-500 tabular-nums">
              {dateRange(a.joined, a.left, a.former) ?? "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function uniqueBy<T>(xs: T[], key: (x: T) => string): T[] {
  const seen = new Set<string>();
  return xs.filter((x) =>
    seen.has(key(x)) ? false : (seen.add(key(x)), true),
  );
}
