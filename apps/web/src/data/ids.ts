// Identifiers shared by the app, the build config and the scripts in
// scripts/atproto. Plain values only: the browser bundle imports this file.
import type { CollectionName } from "./lexicon.gen";

/**
 * The curator repo that holds every record. did:web resolves through
 * https://rednessproject.com/.well-known/did.json; switch to the did:plc once
 * the repo is created on a PDS.
 */
export const REPO_DID = "did:web:rednessproject.com";
export const NS = "com.rednessproject";

/** The production origin, for absolute URLs such as those in sitemap.xml. */
export const SITE_URL = "https://www.rednessproject.com";

/**
 * Collections with a page per record, at /<segment>/<rkey>. src/routes.ts
 * builds the routes from this, react-router.config.ts prerenders a page for
 * every record, and graph.ts links mentions to them.
 */
export const PAGE_SEGMENT = {
  theory: "theories",
  question: "questions",
  argument: "arguments",
  person: "people",
  project: "projects",
  organization: "labs",
} as const satisfies Partial<Record<CollectionName, string>>;
