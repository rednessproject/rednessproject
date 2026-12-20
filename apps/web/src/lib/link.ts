// The one style for text links: names, mentions, references and external
// URLs. Body-coloured text with a faint underline, red on hover. Cards, chips,
// pills, navigation and headings are shaped like controls instead.

const BASE =
  "underline decoration-zinc-300 decoration-1 underline-offset-[3px] transition-colors dark:decoration-zinc-700";

/** A text link. */
export const LINK = `${BASE} hover:text-red-700 hover:decoration-red-400 dark:hover:text-red-400 dark:hover:decoration-red-500`;

/**
 * The text of a link whose hover area is larger than the text: put `group` on
 * the link and this on the text, e.g. a person's name next to their avatar.
 */
export const LINK_TEXT = `${BASE} group-hover:text-red-700 group-hover:decoration-red-400 dark:group-hover:text-red-400 dark:group-hover:decoration-red-500`;
