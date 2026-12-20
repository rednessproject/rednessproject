import { useState } from "react";

import type { Person } from "../data/graph";

const SIZES = {
  // Matches the surrounding font size: font-size is half the parent's (for
  // the initials), so 2em here is 1em of the text.
  inline: "h-[2em] w-[2em] text-[0.5em]",
  sm: "h-7 w-7 text-[11px]",
  lg: "h-24 w-24 text-2xl",
} as const;

function initials(name: string) {
  const parts = name
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter((w) => /^[A-ZÀ-Ý]/.test(w) && !/^[A-Z]\.$/.test(w));
  const first = parts[0]?.[0] ?? name[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1]![0] : "";
  return (first + last).toUpperCase();
}

/**
 * The photo on a Google Scholar profile. Linked, never downloaded: Scholar's
 * robots.txt disallows fetching it, and the photo carries no licence that
 * would let us host a copy.
 */
export function scholarPhotoUrl(scholarId: string) {
  return `https://scholar.googleusercontent.com/citations?view_op=view_photo&user=${encodeURIComponent(scholarId)}`;
}

/**
 * The photo on an X profile, through unavatar.io: X serves avatars only from
 * versioned URLs that need the profile page to find. Linked, never downloaded.
 */
export function xPhotoUrl(handle: string) {
  return `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`;
}

type AvatarPerson = Pick<Person, "name" | "portrait" | "scholar"> &
  Partial<Pick<Person, "social" | "xAvatar">>;

/** Where a person's avatar comes from, if anywhere. */
export function photoSource(
  person: AvatarPerson,
): { src: string; from: "commons" | "x" | "scholar" } | null {
  const commons = person.portrait?.src;
  if (commons) return { src: commons, from: "commons" };
  if (person.xAvatar && person.social?.x)
    return { src: xPhotoUrl(person.social.x), from: "x" };
  if (person.scholar)
    return { src: scholarPhotoUrl(person.scholar), from: "scholar" };
  return null;
}

/** A person's licensed portrait, else a chosen X or Scholar photo, else initials. */
export function Avatar({
  person,
  size = "sm",
}: {
  person: AvatarPerson;
  size?: keyof typeof SIZES;
}) {
  const [failed, setFailed] = useState(false);
  const src = photoSource(person)?.src;
  const base = `${SIZES[size]} shrink-0 rounded-full`;
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${base} bg-zinc-100 object-cover object-top dark:bg-zinc-800`}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`${base} flex items-center justify-center bg-zinc-100 font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400`}
    >
      {initials(person.name)}
    </span>
  );
}
