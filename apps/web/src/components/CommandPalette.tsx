import { Search, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { byId } from "../data/graph";
import { usePalette } from "../lib/palette";
import {
  KIND_LABEL,
  search,
  type SearchHit,
  type SearchItem,
} from "../lib/search";
import { Avatar } from "./Avatar";
import {
  ENTITY_ICON,
  labKindIcon,
  argumentIcon,
  questionIcon,
  theoryCategoryIcon,
} from "./icons";

const SUGGESTIONS = [
  "IIT",
  "Chalmers",
  "Cogitate",
  "Mary's Room",
  "Melloni",
  "Global workspace",
];

export function CommandPalette() {
  const { open, setOpen } = usePalette();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => search(query), [query]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!usePalette.getState().open);
      } else if (
        e.key === "/" &&
        !usePalette.getState().open &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        )
      ) {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  useLayoutEffect(() => highlightMatches(listRef.current, results), [results]);

  if (!open) return null;

  function go(item: SearchItem | undefined) {
    if (!item) return;
    setOpen(false);
    navigate(item.href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-full max-w-xl overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
          <Search size={18} className="shrink-0 text-zinc-400" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search theories, people, projects, labs, questions…"
            className="h-12 flex-1 bg-transparent text-base outline-none placeholder:text-zinc-400"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="palette-results"
            aria-activedescendant={
              results[active] ? `palette-${active}` : undefined
            }
          />
          <kbd className="rounded border border-zinc-200 px-1.5 text-xs text-zinc-500 dark:border-zinc-700">
            esc
          </kbd>
        </div>

        {query.trim() === "" ? (
          <div className="p-4 text-sm text-zinc-500">
            <p className="mb-2">Try</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setQuery(s)}
                  className="rounded-full border border-zinc-200 px-3 py-1 hover:border-red-400 hover:text-red-700 dark:border-zinc-700 dark:hover:text-red-400"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : results.length === 0 ? (
          <p className="p-6 text-center text-sm text-zinc-500">
            No matches for “{query}”.
          </p>
        ) : (
          <ul
            ref={listRef}
            id="palette-results"
            role="listbox"
            className="max-h-[60vh] overflow-y-auto py-2"
          >
            {results.map((item, i) => (
              <li key={`${item.kind}:${item.id}`} role="presentation">
                {(i === 0 || results[i - 1]?.kind !== item.kind) && (
                  <div className="flex items-center gap-1.5 px-4 pt-2 pb-1 text-xs font-medium tracking-wide text-zinc-400 uppercase">
                    <GroupIcon kind={item.kind} />
                    {KIND_LABEL[item.kind]}
                  </div>
                )}
                <button
                  type="button"
                  id={`palette-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => go(item)}
                  className={`flex w-full items-start gap-3 px-4 py-2 text-left ${
                    i === active ? "bg-red-50 dark:bg-red-950/40" : ""
                  }`}
                >
                  <ResultIcon item={item} active={i === active} />
                  <span className="flex min-w-0 flex-col">
                    <span data-field="title" className="text-sm font-medium">
                      {item.title}
                    </span>
                    {(item.subtitle || !!item.authors?.length) && (
                      <span className="flex min-w-0 items-center gap-x-2.5 text-xs text-zinc-500">
                        {item.subtitle && (
                          <span data-field="subtitle" className="truncate">
                            {item.subtitle}
                          </span>
                        )}
                        {item.subtitle && !!item.authors?.length && (
                          <span aria-hidden>·</span>
                        )}
                        {item.authors?.map((name, j) => (
                          <AuthorName
                            key={`${name}-${j}`}
                            name={name}
                            id={item.authorIds?.[j] ?? null}
                            index={j}
                          />
                        ))}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-4 border-t border-zinc-200 px-4 py-2 text-xs text-zinc-400 dark:border-zinc-800">
          <span>↑↓ navigate</span>
          <span>↵ open</span>
          <span>⌘K toggle</span>
        </div>
      </div>
    </div>
  );
}

const HIGHLIGHT = "palette-match";

/**
 * Marks matched characters with the CSS Custom Highlight API, so the result
 * text stays a single text node instead of being split into <mark>s.
 * Styled by `::highlight(palette-match)` in index.css. Returns a cleanup.
 */
function highlightMatches(list: HTMLElement | null, results: SearchHit[]) {
  if (!list || typeof CSS === "undefined" || !CSS.highlights) return;
  const highlight = new Highlight();
  for (const el of list.querySelectorAll<HTMLElement>("[data-field]")) {
    const index = Number(
      el.closest("[data-index]")?.getAttribute("data-index"),
    );
    const field = el.dataset.field;
    const text = el.firstChild;
    const matches = results[index]?.matches;
    const ranges =
      field === "author"
        ? matches?.authors?.[Number(el.dataset.author)]
        : matches?.[field as "title" | "subtitle"];
    if (!(text instanceof Text) || !ranges) continue;
    for (const [start, end] of ranges) {
      if (end >= text.length) continue;
      const range = new Range();
      range.setStart(text, start);
      range.setEnd(text, end + 1);
      highlight.add(range);
    }
  }
  CSS.highlights.set(HIGHLIGHT, highlight);
  return () => {
    CSS.highlights.delete(HIGHLIGHT);
  };
}

/** The most specific icon for a result: its category or kind where known. */
function resultIcon(item: SearchItem): LucideIcon {
  switch (item.kind) {
    case "theory":
      return theoryCategoryIcon(byId.theory.get(item.id)?.category);
    case "lab":
      return labKindIcon(byId.lab.get(item.id)?.kind);
    case "question":
      return questionIcon(item.id);
    case "argument":
      return argumentIcon(byId.argument.get(item.id));
    default:
      return ENTITY_ICON[item.kind];
  }
}

function ResultIcon({ item, active }: { item: SearchItem; active: boolean }) {
  const person = item.kind === "person" ? byId.person.get(item.id) : undefined;
  if (person) return <Avatar person={person} />;
  const Icon = resultIcon(item);
  return (
    <Icon
      size={16}
      className={`mt-0.5 shrink-0 ${active ? "text-red-600" : "text-zinc-400"}`}
      aria-hidden
    />
  );
}

/**
 * A theory author with avatar, like PersonName on theory cards. The name is
 * the span's only text node, so its search matches can be highlighted.
 */
function AuthorName({
  name,
  id,
  index,
}: {
  name: string;
  id: string | null;
  index: number;
}) {
  const p = id ? byId.person.get(id) : undefined;
  return (
    <span
      className={`inline-flex min-w-0 items-center gap-[0.35em] ${p ? "" : "opacity-50"}`}
    >
      <Avatar
        person={p ?? { name, portrait: null, scholar: null }}
        size="inline"
      />
      <span data-field="author" data-author={index} className="truncate">
        {name}
      </span>
    </span>
  );
}

function GroupIcon({ kind }: { kind: SearchItem["kind"] }) {
  const Icon = ENTITY_ICON[kind];
  return <Icon size={12} aria-hidden />;
}
