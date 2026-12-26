import { useLocation } from "react-router";

import { SITE_URL } from "../data/ids";

/** Search engines cut result snippets at about this many characters. */
const MAX_DESCRIPTION = 160;

/** Shortens text to a search snippet, ending on a whole word. */
function snippet(text: string) {
  const s = text.replace(/\s+/g, " ").trim();
  if (s.length <= MAX_DESCRIPTION) return s;
  const cut = s.slice(0, MAX_DESCRIPTION);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.–—-]+$/, "")}…`;
}

/**
 * The page's search description and canonical URL, hoisted into <head> by
 * React. The canonical URL has no query string, so filtered lists count as the
 * list itself, and matches the page's entry in sitemap.xml.
 */
export function PageMeta({ description }: { description: string }) {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, "") || "/";
  return (
    <>
      <meta name="description" content={snippet(description)} />
      <link rel="canonical" href={SITE_URL + path} />
    </>
  );
}
