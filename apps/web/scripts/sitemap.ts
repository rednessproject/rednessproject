// Writes dist/client/sitemap.xml, listing every page the build prerendered.
// It reads the built HTML files rather than the route list, so the sitemap
// holds exactly the pages that exist. public/robots.txt points crawlers here.
//
// Runs after `react-router build` as part of `yarn build`.
import { readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { SITE_URL } from "../src/data/ids.ts";

const CLIENT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../dist/client",
);

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Every <dir>/index.html is the page at /<dir>. The SPA fallback is not a page.
const paths = readdirSync(CLIENT, { recursive: true, encoding: "utf8" })
  .filter((f) => f === "index.html" || f.endsWith("/index.html"))
  .map((f) => {
    const dir = dirname(f);
    return dir === "."
      ? "/"
      : `/${dir.split(/[\\/]/).map(encodeURIComponent).join("/")}`;
  })
  .sort();

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${escapeXml(SITE_URL + p)}</loc></url>`).join("\n")}
</urlset>
`;

writeFileSync(join(CLIENT, "sitemap.xml"), xml);
console.log(`sitemap.xml: ${paths.length} pages`);
