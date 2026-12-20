# Redness Project ATProto repo

This folder holds the knowledge base as ATProto records: every theory, person, organization, project, membership, question, argument and paper, linked to each other by `at://` URIs. It is the source of truth: the web app reads it, and a future PDS can be loaded from it. Edit records here, not in the app.

## Layout

```
atproto/
  lexicons/com/rednessproject/       Lexicon schemas, edited by hand
  records/<collection>/<rkey>.json   One record per file: the value written to a PDS
  blobs/<cid>.<ext>                  Blob files (portraits), named by CID
  index/backlinks/<collection>.json  Derived: who links to each record
```

Every record lives in one curator repo, `did:web:rednessproject.com`, set in `apps/web/src/data/ids.ts`. A record's URI is `at://did:web:rednessproject.com/<collection>/<rkey>`, where the collection is the folder name and the rkey is the file name.

## Collections

<!-- counts:start -->

| Collection                          | Records | Record key                 | Links to                                                  |
| ----------------------------------- | ------- | -------------------------- | --------------------------------------------------------- |
| `com.rednessproject.person`         | 865     | slug                       | papers (key and most-cited); its own ATProto DID          |
| `com.rednessproject.organization`   | 46      | slug                       | none                                                      |
| `com.rednessproject.project`        | 28      | slug                       | theories, papers                                          |
| `com.rednessproject.membership`     | 585     | `<subject>.<person>[.n]`   | person (`member`), organization or project (`subject`)    |
| `com.rednessproject.theory`         | 513     | slug                       | category, proponents, papers                              |
| `com.rednessproject.theoryCategory` | 24      | slug, `<parent>.<slug>`    | parent category                                           |
| `com.rednessproject.question`       | 12      | slug                       | none                                                      |
| `com.rednessproject.argument`       | 198     | slug                       | questions, operations, related arguments, authors, papers |
| `com.rednessproject.operation`      | 17      | slug                       | none                                                      |
| `com.rednessproject.prediction`     | 13      | argument slug              | argument, theories                                        |
| `com.rednessproject.paper`          | 4,209   | `<surname>-<year>-<title>` | authors                                                   |

<!-- counts:end -->

The Records column is rewritten by `yarn atproto:index`.

Shared types are in `com.rednessproject.defs` (rich text, partial dates, timeline events, person and named-agent references) and `com.rednessproject.richtext.facet`.

## How records link

**Fields.** Structured relations are `at://` URIs in named fields, and each relation is stored once, on one side. A theory lists its proponents, a project lists the theories it tests, and a membership names a person and an organization or project. A person record does not list its labs or theories.

**In-text mentions.** Every prose field is rich text: `{ text, facets }`, the same shape Bluesky uses for posts. A facet marks a UTF-8 byte range of the text and links it to a record (`#entity`) or a web page (`#link`):

```json
{
  "text": "Originator of Integrated Information Theory and researcher on sleep and consciousness.",
  "facets": [
    {
      "index": { "byteStart": 14, "byteEnd": 43 },
      "features": [
        {
          "$type": "com.rednessproject.richtext.facet#entity",
          "uri": "at://did:web:rednessproject.com/com.rednessproject.theory/integrated-information-theory"
        }
      ]
    }
  ]
}
```

`@atproto/api`'s `RichText` can split such a text into segments, and can edit it while keeping the facet offsets correct. The app renders facets with its own small component (`apps/web/src/components/RichText.tsx`), so the browser bundle does not include `@atproto/api`.

**Backlinks.** ATProto links point one way. `index/backlinks/` holds the reverse direction for every record: each record that links to it, through which field, and whether the link is a mention. This is what makes mentions bidirectional. An AppView would build the same index by crawling the repo. The web app derives the same reverse links itself when it loads, for its "Mentioned in" sections, so it does not ship this index.

## How the app reads it

`apps/web/scripts/atproto/vite-plugin.ts` serves every record as the module `virtual:atproto-repo` and every blob at `/blobs/<cid>.<ext>`. In dev, saving a record reloads the page. A build bundles the records, copies `blobs/` into `dist/client/blobs`, and prerenders a static HTML page for every theory, question, argument, person, project and lab (the list is in `apps/web/react-router.config.ts`). `apps/web/src/data/graph.ts` resolves the links into the pages' view of people, theories, projects, labs, questions and arguments. The record types in `apps/web/src/data/lexicon.gen.ts` are generated from the lexicons; `apps/web/src/data/lexicon.ts` re-exports them and names the parts the app uses on their own.

## Workflow

After editing records, run these from `apps/web`:

| Command               | What it does                                                                                                                                                                                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `yarn atproto:facets` | Recomputes mention facets in all records and rebuilds the index and README counts.                                                                                                                                                                                     |
| `yarn atproto:index`  | Rebuilds `index/` and the record counts in this README from the records.                                                                                                                                                                                               |
| `yarn atproto:check`  | Validates records against their lexicons; checks links, dates, ROR IDs, facet ranges, blob files and portrait licences; and checks that lexicon paths, record folders, blobs and mention overrides line up. The comment at the top of `validate.ts` lists every check. |
| `yarn atproto:types`  | Regenerates `apps/web/src/data/lexicon.gen.ts`. Run it after editing a lexicon.                                                                                                                                                                                        |

CI runs all of these on every pull request and fails if the records are invalid, or if the facets, index or generated types differ from what the commands produce.

To add a portrait, put the file in `blobs/` named by its CID (`blobCid` in `apps/web/scripts/atproto/repo.ts` computes it), and reference it from the person's `portrait.image`.

Mention detection matches record names, aliases, abbreviations and paper titles in prose. A surname on its own links only to a person the record already involves, or one named in full in the same text. Mention corrections go in `apps/web/scripts/atproto/mention-overrides.ts`: extra names a record goes by, names too generic to link, and per-record blocks. Facets are recomputed from scratch on every run, so a facet edited by hand in a record would be overwritten.

## Decisions to know about

- **Record keys are the app's current slugs.** URIs are therefore stable against today's routes. Theory slugs keep the author part (`dennett-s-illusionism`), because without it 9 names collide, such as two `absolute-idealism` and three `hylomorphism`. A rename must keep the record key, or every link to the record breaks.
- **Papers are one record per work.** They are matched by DOI, then OpenAlex ID, then title. Two records with the same title stay separate when their DOI, OpenAlex ID or year differs, which keeps editions and reviews apart. A person's curated key paper with no listed authors gets that person as its author.
- **Portraits are blob references.** A blob reference holds a real CID (raw codec, sha2-256), so uploading the file to a PDS yields the same reference.
- **Person `account` fields hold real DIDs,** resolved from each person's Bluesky handle at migration time.
- **Organizations carry ROR IDs where ROR has one.** `identifiers.ror` is the organization's own ID (4 have one: Allen Institute, Mind & Life Institute, TWCF and UNICOG). Most labs and centres have none, so `institutionRor` lists their host institutions, most specific first. Seven organizations have neither: AMCS, ASSC, Bicameral Labs, CIMC, Eleos AI, QRI and Research Philanthropy Advisors.
- **Order is data.** Questions and operations have a `position` in the catalogue, an argument lists its questions with the most central first, and memberships have a `position` in their subject's roster.
- **Arguments link to questions, not to one category.** An argument lists every question it bears on, each with a role (`poses`, `argues` or `tests`) and, for the last two, a one-sentence `claim`. Relations between arguments (`reply-to`, `variant-of`, `tests`) are stored on the later argument; the app derives the reverse direction.
- **Memberships with an unknown leaving date** have `former: true` and no `left` date.
- **Records converted from the old data share one `createdAt`,** the migration date `2026-12-13`.

## Licence

The data is CC BY 4.0, except for third-party material: the theory summaries and taxonomy adapted from the Landscape of Consciousness, and portraits. See [LICENSE.md](LICENSE.md).

## Known gaps

- `did:web:rednessproject.com` only resolves once `https://rednessproject.com/.well-known/did.json` is served, or after switching to a `did:plc` when the repo is created on a PDS.
- `r-l-carhart-harris` and `robin-carhart-harris` are the same person, split in the source data.
- Thomas Bever's portrait has no author, because Wikimedia Commons returned template text instead of a name.
- Five portraits state no licence or source page: Colin McGinn, Johannes Kleiner, Masafumi Oizumi, Michael Graziano and Tim Ludwig. `yarn atproto:check` lets them through only because they are listed in `PORTRAITS_PENDING_LICENCE` in `apps/web/scripts/atproto/validate.ts`; any other portrait without both fails the check.
- The Wikidata/OpenAlex enrichment and the `c_questions.md` parser were retired with the old data. Refreshing citation counts or adding people's identifiers is manual until they are rewritten to update records.
