import type { ReactNode } from "react";
import { Links, Meta, Scripts, ScrollRestoration } from "react-router";

import { ErrorPage } from "./routes/ErrorPage";
import { Layout as AppLayout } from "./routes/Layout";

import "./index.css";

// Runs before first paint, so prerendered pages show the saved theme without a
// light flash, and the shortcut hint shows ⌘ or Ctrl without a hydration
// mismatch. Same "theme" key as src/lib/theme.ts.
const BEFORE_PAINT = `try {
  var t = localStorage.getItem("theme");
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
} catch (e) {}
if (/Mac|iPhone|iPad/.test(navigator.platform))
  document.documentElement.dataset.platform = "mac";`;

/** The HTML document around every page, the error page and the SPA fallback. */
export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta
          name="description"
          content="The open consciousness research program."
        />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <script dangerouslySetInnerHTML={{ __html: BEFORE_PAINT }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default AppLayout;

export const ErrorBoundary = ErrorPage;

/** Shown by the SPA fallback page until the app has loaded. */
export function HydrateFallback() {
  return null;
}
