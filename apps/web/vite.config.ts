import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

import { atprotoRepo } from "./scripts/atproto/vite-plugin.ts";

// https://vite.dev/config/
// React Router's plugin replaces @vitejs/plugin-react; its settings are in
// react-router.config.ts.
export default defineConfig({
  plugins: [tailwindcss(), reactRouter(), atprotoRepo()],
});
