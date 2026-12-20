/** Every record in atproto/records, served by scripts/atproto/vite-plugin.ts. */
declare module "virtual:atproto-repo" {
  const records: { collection: string; rkey: string; value: unknown }[];
  export default records;
}
