/** @type {import('@yarnpkg/types')} */
const { defineConfig } = require("@yarnpkg/types");

const TW_SEMVER = "^4.3.5";

const SEMVER_CONSTRAINTS = {
  react: "^19.3.1",
  "react-dom": "^19.3.1",
  "@types/react": "^19.3.3",
  "@types/react-dom": "^19.3.0",
  typescript: "7.0.2",
  "@tailwindcss/postcss": TW_SEMVER,
  tailwindcss: TW_SEMVER,
  "@tailwindcss/vite": TW_SEMVER,
};

module.exports = defineConfig({
  async constraints({ Yarn }) {
    for (const [pkg, version] of Object.entries(SEMVER_CONSTRAINTS)) {
      for (const dep of Yarn.dependencies({ ident: pkg })) {
        dep.update(version);
      }
    }
  },
});
