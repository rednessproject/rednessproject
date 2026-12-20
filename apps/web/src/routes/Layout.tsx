import { Search } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router";

import { CommandPalette } from "../components/CommandPalette";
import { ENTITY_ICON } from "../components/icons";
import { ThemeSwitcher } from "../components/ThemeSwitcher";
import { usePalette } from "../lib/palette";

const NAV = [
  { to: "/theories", label: "Theories", Icon: ENTITY_ICON.theory },
  { to: "/questions", label: "Questions", Icon: ENTITY_ICON.question },
  { to: "/people", label: "People", Icon: ENTITY_ICON.person },
  { to: "/projects", label: "Projects", Icon: ENTITY_ICON.project },
  { to: "/labs", label: "Labs", Icon: ENTITY_ICON.lab },
];

export function Layout() {
  const setOpen = usePalette((s) => s.setOpen);

  return (
    <div className="flex min-h-svh flex-col bg-white font-sans text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/85 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/85">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-6">
          <Link to="/" className="flex items-center gap-2">
            {/* The wordmark is all lowercase, so its visual middle is the
                x-height's middle, ~0.09em below the line box's center. */}
            <span
              className="h-3 w-3 translate-y-[0.09em] rounded-full bg-red-600"
              aria-hidden
            />
            <span>
              <span className="font-semibold">redness</span>
              <span className="font-light text-zinc-500 dark:text-zinc-400">
                project
              </span>
            </span>
          </Link>
          <nav className="hidden gap-4 text-sm sm:flex">
            {NAV.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                title={label}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 ${
                    isActive
                      ? "text-red-700 dark:text-red-400"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`
                }
              >
                <Icon size={15} aria-hidden />
                {/* Labels only when there is room; icons alone on small screens. */}
                <span className="hidden md:inline">{label}</span>
              </NavLink>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="ml-auto flex h-8 w-48 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm text-zinc-400 hover:border-zinc-300 lg:w-56 dark:border-zinc-800 dark:hover:border-zinc-700"
          >
            <Search size={14} aria-hidden />
            Search…
            <kbd className="ml-auto rounded border border-zinc-200 px-1.5 text-xs dark:border-zinc-700">
              {/* data-platform is set before first paint in src/root.tsx. */}
              <span className="hidden in-data-[platform=mac]:inline">⌘</span>
              <span className="in-data-[platform=mac]:hidden">Ctrl </span>K
            </kbd>
          </button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <Outlet />
      </main>
      <footer className="border-t border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
          <div className="flex flex-col gap-1">
            <a
              href="https://x.com/rednessproject"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <svg
                viewBox="0 0 24 24"
                width={14}
                height={14}
                fill="currentColor"
                aria-hidden
              >
                <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
              </svg>
              @rednessproject
            </a>
            <a
              href="https://bsky.app/profile/rednessproject.bsky.social"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <svg
                viewBox="0 0 24 24"
                width={14}
                height={14}
                fill="currentColor"
                aria-hidden
              >
                <path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z" />
              </svg>
              @rednessproject
            </a>
            <a
              href="https://github.com/rednessproject/rednessproject"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <svg
                viewBox="0 0 24 24"
                width={14}
                height={14}
                fill="currentColor"
                aria-hidden
              >
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
              rednessproject
            </a>
          </div>
          <ThemeSwitcher />
        </div>
      </footer>
      <CommandPalette />
    </div>
  );
}
