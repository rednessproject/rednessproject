import { CalendarDays, Users } from "lucide-react";
// Projects and labs share a member/timeline layout.
import { Link, useParams } from "react-router";

import {
  ENTITY_ICON,
  PAPER_ICON,
  labKindIcon,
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
  Section,
  Timeline,
  dateRange,
} from "../components/ui";
import { byId, labs, type Member, projects } from "../data/graph";
import { labDescription, projectDescription } from "../lib/descriptions";
import { LINK } from "../lib/link";

export function ProjectList() {
  return (
    <>
      <PageHeader
        icon={ENTITY_ICON.project}
        title="Projects"
        description={`${projects.length} consciousness research projects: adversarial collaborations and shared resources, with members, timelines and papers.`}
        subtitle="Adversarial collaborations and shared research resources."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {projects.map((p) => (
          <Link
            key={p.id}
            to={`/projects/${p.id}`}
            className="rounded-lg border border-zinc-200 p-5 hover:border-red-300 dark:border-zinc-800 dark:hover:border-red-900"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-2 font-semibold">
                <ENTITY_ICON.project
                  size={16}
                  className="text-red-600"
                  aria-hidden
                />
                {p.name}
              </h2>
              <span className="text-xs text-zinc-500 tabular-nums">
                {dateRange(p.start, p.end)}
              </span>
            </div>
            {p.fullName && (
              <p className="text-sm text-zinc-500">{p.fullName}</p>
            )}
            <p className="mt-2 line-clamp-3 text-sm text-zinc-600 dark:text-zinc-400">
              <RichText value={p.description} plain />
            </p>
            <p className="mt-3 text-xs text-zinc-500">
              {p.memberIds.length} people{p.status ? ` · ${p.status}` : ""}
            </p>
          </Link>
        ))}
      </div>
      {!projects.length && <Empty>No projects loaded.</Empty>}
    </>
  );
}

export function ProjectPage() {
  const { id = "" } = useParams();
  const p = byId.project.get(id);
  if (!p) return <NotFound what="Project" />;
  const theories = p.theories.flatMap((id) => byId.theory.get(id) ?? []);
  return (
    <>
      <PageHeader
        icon={ENTITY_ICON.project}
        eyebrow="Project"
        title={p.name}
        description={projectDescription(p)}
        subtitle={p.fullName}
      />
      {p.description && (
        <p className="mb-6 max-w-3xl">
          <RichText value={p.description} />
        </p>
      )}
      <Dl
        items={[
          ["Period", dateRange(p.start, p.end)],
          [
            "Status",
            p.status ? (
              <>
                {p.status}
                {p.statusNote && (
                  <span className="block text-xs text-zinc-500">
                    <RichText value={p.statusNote} />
                  </span>
                )}
              </>
            ) : null,
          ],
          ["Funder", p.funding ? <RichText value={p.funding} /> : null],
          ["Program", p.program ? <RichText value={p.program} /> : null],
          ["Website", p.url ? <ExternalLink href={p.url} /> : null],
          [
            "Theories tested",
            theories.length ? (
              <span className="flex flex-wrap gap-2">
                {theories.map((t) => (
                  <Chip
                    key={t.id}
                    to={`/theories/${t.id}`}
                    icon={theoryCategoryIcon(t.category)}
                  >
                    {t.name}
                  </Chip>
                ))}
              </span>
            ) : null,
          ],
        ]}
      />
      <Members members={p.members} />
      {!!p.timeline.length && (
        <Section icon={CalendarDays} title="Timeline" count={p.timeline.length}>
          <Timeline events={p.timeline} />
        </Section>
      )}
      {!!p.papers.length && (
        <Section icon={PAPER_ICON} title="Papers" count={p.papers.length}>
          <PaperList papers={p.papers} />
        </Section>
      )}
      <MentionedIn collection="project" id={p.id} />
    </>
  );
}

const KIND_LABEL: Record<string, string> = {
  lab: "Labs",
  institute: "Institutes",
  organization: "Organizations",
  funder: "Funders",
  program: "Programs",
};

export function LabList() {
  const groups = new Map<string, typeof labs>();
  for (const l of labs) {
    const k = l.kind ?? "organization";
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  const order = ["lab", "institute", "organization", "program", "funder"];
  const sorted = [...groups.entries()].sort(
    (a, b) => order.indexOf(a[0]) - order.indexOf(b[0]),
  );
  return (
    <>
      <PageHeader
        icon={ENTITY_ICON.lab}
        title="Labs & organizations"
        description={`${labs.length} research groups, institutes and funders in consciousness research, with their members and projects.`}
        subtitle={`${labs.length} research groups, institutes and funders.`}
      />
      {sorted.map(([kind, list]) => (
        <Section
          key={kind}
          icon={labKindIcon(kind)}
          title={KIND_LABEL[kind] ?? kind}
          count={list.length}
        >
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {list.map((l) => (
              <li key={l.id} className="text-sm">
                <Link to={`/labs/${l.id}`} className={`font-medium ${LINK}`}>
                  {l.name}
                </Link>
                <span className="block text-xs text-zinc-500">
                  {[l.institution, l.location].filter(Boolean).join(" · ")}
                  {l.memberIds.length ? ` · ${l.memberIds.length} people` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}

export function LabPage() {
  const { id = "" } = useParams();
  const l = byId.lab.get(id);
  if (!l) return <NotFound what="Lab" />;
  // Projects that list a member of this lab.
  const related = projects.filter((p) =>
    p.memberIds.some((m) => l.memberIds.includes(m)),
  );
  return (
    <>
      <PageHeader
        icon={labKindIcon(l.kind)}
        eyebrow={l.kind ?? "Organization"}
        title={l.name}
        description={labDescription(l)}
        subtitle={[l.institution, l.location].filter(Boolean).join(" · ")}
      />
      {l.description && (
        <p className="mb-6 max-w-3xl">
          <RichText value={l.description} />
        </p>
      )}
      <Dl
        items={[
          ["Founded", l.founded],
          ["Website", l.url ? <ExternalLink href={l.url} /> : null],
          [
            "Related projects",
            related.length ? (
              <span className="flex flex-wrap gap-2">
                {related.map((p) => (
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
        ]}
      />
      <Members members={l.members} />
      {!!l.timeline.length && (
        <Section icon={CalendarDays} title="Timeline" count={l.timeline.length}>
          <Timeline events={l.timeline} />
        </Section>
      )}
      <MentionedIn collection="organization" id={l.id} />
    </>
  );
}

/** Members grouped by their roster section, in roster order. */
function Members({ members }: { members: Member[] }) {
  if (!members.length)
    return (
      <Section icon={Users} title="Members">
        <Empty>No members recorded.</Empty>
      </Section>
    );
  const groups = new Map<string, Member[]>();
  for (const m of members) {
    const g = m.section ?? "Members";
    groups.set(g, [...(groups.get(g) ?? []), m]);
  }
  return (
    <Section
      icon={Users}
      title="Members"
      count={new Set(members.map((m) => m.personId)).size}
    >
      {[...groups.entries()].map(([group, ms]) => (
        <div key={group} className="mb-5">
          {groups.size > 1 && (
            <h3 className="mb-1 text-sm font-medium text-zinc-500">{group}</h3>
          )}
          <table className="w-full text-left text-sm">
            <tbody>
              {ms.map((m, i) => (
                <tr
                  key={i}
                  className="border-t border-zinc-100 align-top dark:border-zinc-900"
                >
                  <td className="w-1/3 py-1.5 pr-4 font-medium">
                    <PersonLink id={m.personId} fallback={m.name} />
                  </td>
                  <td className="py-1.5 pr-4">
                    {m.role}
                    {m.institution && (
                      <span className="block text-xs text-zinc-500">
                        {m.institution}
                      </span>
                    )}
                    {m.note && (
                      <span className="block text-xs text-zinc-500">
                        <RichText value={m.note} />
                      </span>
                    )}
                  </td>
                  <td className="py-1.5 text-right whitespace-nowrap text-zinc-500 tabular-nums">
                    {dateRange(m.joined, m.left, m.former) ?? ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </Section>
  );
}
