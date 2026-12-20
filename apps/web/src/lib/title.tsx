export const SITE_TITLE = "redness project";

/**
 * The document title, "<title> | redness project", or the site name alone.
 * React hoists it into <head>, so prerendered pages carry it in their HTML.
 */
export function PageTitle({ title }: { title?: string }) {
  return <title>{title ? `${title} | ${SITE_TITLE}` : SITE_TITLE}</title>;
}
