import { Search } from "lucide-react";
import { Link } from "react-router";

import { ENTITY_ICON } from "../components/icons";
import {
  labs,
  peopleList,
  projects,
  properTheories,
  args,
} from "../data/graph";
import { PageMeta } from "../lib/meta";
import { usePalette } from "../lib/palette";
import { PageTitle } from "../lib/title";

const INTRO =
  "An open map of consciousness research: who argues what, which theories are being tested, and by whom.";

export function Home() {
  const setOpen = usePalette((s) => s.setOpen);
  const cards = [
    {
      to: "/theories",
      Icon: ENTITY_ICON.theory,
      label: "Theories",
      n: properTheories.length,
      text: "Positions on what consciousness is, from the Landscape of Consciousness and the ARC program.",
    },
    {
      to: "/questions",
      Icon: ENTITY_ICON.question,
      label: "Questions & arguments",
      n: args.length,
      text: "Thought experiments, arguments and empirical paradigms, linked to the open questions they bear on.",
    },
    {
      to: "/people",
      Icon: ENTITY_ICON.person,
      label: "People",
      n: peopleList.length,
      text: "Researchers and philosophers, with their papers, arguments and affiliations.",
    },
    {
      to: "/projects",
      Icon: ENTITY_ICON.project,
      label: "Projects",
      n: projects.length,
      text: "Adversarial collaborations and shared resources, with members and timelines.",
    },
    {
      to: "/labs",
      Icon: ENTITY_ICON.lab,
      label: "Labs & organizations",
      n: labs.length,
      text: "Research groups, institutes and funders behind the projects.",
    },
  ];
  return (
    <div>
      <PageTitle />
      <PageMeta description={INTRO} />
      <section className="mb-12">
        <h1 className="text-4xl font-semibold tracking-tight">Redness</h1>
        <p className="mt-3 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
          {INTRO}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-6 flex w-full max-w-md items-center gap-3 rounded-lg border border-zinc-200 px-4 py-3 text-left text-zinc-400 shadow-sm hover:border-red-300 dark:border-zinc-800"
        >
          <Search size={16} aria-hidden />
          Search anything…
          <kbd className="ml-auto rounded border border-zinc-200 px-1.5 text-xs dark:border-zinc-700">
            ⌘K
          </kbd>
        </button>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="rounded-lg border border-zinc-200 p-5 hover:border-red-300 dark:border-zinc-800 dark:hover:border-red-900"
          >
            <div className="flex items-baseline justify-between">
              <h2 className="flex items-center gap-2 font-semibold">
                <c.Icon size={18} className="text-red-600" aria-hidden />
                {c.label}
              </h2>
              <span className="text-2xl font-semibold text-red-700 tabular-nums dark:text-red-400">
                {c.n}
              </span>
            </div>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              {c.text}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
