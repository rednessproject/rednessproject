import { Link } from "react-router";

import { entityLink } from "../data/graph";
import type { RichText as RichTextValue } from "../data/lexicon";
import { LINK } from "../lib/link";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

type Segment = { text: string; uri?: string; external?: boolean };

/** Splits text at its facets, whose offsets are UTF-8 bytes. */
function segments(value: RichTextValue): Segment[] {
  const bytes = encoder.encode(value.text);
  const out: Segment[] = [];
  let pos = 0;
  for (const f of value.facets ?? []) {
    const { byteStart, byteEnd } = f.index;
    if (byteStart < pos || byteEnd > bytes.length) continue;
    if (byteStart > pos)
      out.push({ text: decoder.decode(bytes.slice(pos, byteStart)) });
    const feature = f.features[0];
    out.push({
      text: decoder.decode(bytes.slice(byteStart, byteEnd)),
      uri: feature?.uri,
      external: feature?.$type.endsWith("#link"),
    });
    pos = byteEnd;
  }
  if (pos < bytes.length) out.push({ text: decoder.decode(bytes.slice(pos)) });
  return out;
}

/**
 * Text with its mentions linked: people, theories, projects, labs and
 * arguments to their pages, papers and URLs to the web. Use `plain` inside
 * an element that is already a link.
 */
export function RichText({
  value,
  plain = false,
}: {
  value: RichTextValue | null | undefined;
  plain?: boolean;
}) {
  if (!value) return null;
  if (plain || !value.facets?.length) return <>{value.text}</>;
  return (
    <>
      {segments(value).map((s, i) => {
        if (!s.uri) return s.text;
        const target = s.external
          ? { href: s.uri, external: true }
          : entityLink(s.uri);
        if (!target) return s.text;
        if (target.external)
          return (
            <a
              key={i}
              href={target.href}
              target="_blank"
              rel="noreferrer"
              className={LINK}
            >
              {s.text}
            </a>
          );
        return (
          <Link key={i} to={target.href} className={LINK}>
            {s.text}
          </Link>
        );
      })}
    </>
  );
}
