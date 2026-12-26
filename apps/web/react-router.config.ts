import type { Config } from "@react-router/dev/config";

import { readRecords } from "./scripts/atproto/repo.ts";
import { NS, PAGE_SEGMENT } from "./src/data/ids.ts";

const segment = PAGE_SEGMENT as Record<string, string | undefined>;

export default {
  appDirectory: "src",
  buildDirectory: "dist",
  // A static site: every page is rendered to HTML at build time. `yarn build`
  // copies the SPA fallback to dist/client/404.html, which Vercel serves with
  // status 404 for any other URL, so search engines don't index those.
  ssr: false,
  prerender: {
    paths: ({ getStaticPaths }) => [
      ...getStaticPaths(),
      ...readRecords().flatMap((r) => {
        const s = segment[r.collection.slice(NS.length + 1)];
        return s ? [`/${s}/${r.rkey}`] : [];
      }),
    ],
    concurrency: 8,
  },
} satisfies Config;
