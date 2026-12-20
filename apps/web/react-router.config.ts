import type { Config } from "@react-router/dev/config";

import { readRecords } from "./scripts/atproto/repo.ts";
import { NS, PAGE_SEGMENT } from "./src/data/ids.ts";

const segment = PAGE_SEGMENT as Record<string, string | undefined>;

export default {
  appDirectory: "src",
  buildDirectory: "dist",
  // A static site: every page is rendered to HTML at build time, and any
  // other URL gets the SPA fallback (dist/client/__spa-fallback.html).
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
