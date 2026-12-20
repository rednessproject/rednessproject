// Serves the ATProto repo to the app.
//
//   import repo from "virtual:atproto-repo"   every record in atproto/records
//   /blobs/<cid>.<ext>                        files in atproto/blobs
//
// In dev, editing a record reloads the page. In a build, the records are
// bundled and every blob is copied to dist/client/blobs.
import { readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import type { Plugin } from "vite";

import { BLOBS, readRecords, RECORDS } from "./repo.ts";

const ID = "virtual:atproto-repo";
const RESOLVED = `\0${ID}`;

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export function atprotoRepo(): Plugin {
  return {
    name: "atproto-repo",
    resolveId: (id) => (id === ID ? RESOLVED : undefined),
    load(id) {
      if (id !== RESOLVED) return;
      const records = readRecords().map((r) => {
        // The app reads neither; the collection already names the type.
        const { $type: _type, createdAt: _createdAt, ...value } = r.value;
        return { collection: r.collection, rkey: r.rkey, value };
      });
      // JSON.parse of a string literal is faster to load than an object literal.
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(records))});`;
    },
    configureServer(server) {
      server.watcher.add([RECORDS, BLOBS]);
      server.watcher.on("all", (_event, file) => {
        if (!file.startsWith(RECORDS)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      });
      server.middlewares.use("/blobs", (req, res, next) => {
        const name = decodeURIComponent((req.url ?? "").replace(/^\//, ""));
        if (!/^[a-z0-9]+\.[a-z]+$/.test(name)) return next();
        try {
          const body = readFileSync(join(BLOBS, name));
          res.setHeader(
            "Content-Type",
            MIME[extname(name)] ?? "application/octet-stream",
          );
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          res.end(body);
        } catch {
          next();
        }
      });
    },
    generateBundle() {
      // The prerender build also bundles for the server, which needs no blobs.
      if (this.environment.name !== "client") return;
      for (const name of readdirSync(BLOBS))
        this.emitFile({
          type: "asset",
          fileName: `blobs/${name}`,
          source: readFileSync(join(BLOBS, name)),
        });
    },
  };
}
