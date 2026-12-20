// Generated from atproto/lexicons by apps/web/scripts/atproto/gen-types.ts.
// Do not edit: change the lexicon, then run `yarn atproto:types` in apps/web.

export const NS = "com.rednessproject";

/** A union member: the def's fields plus the $type that names it. */
export type Typed<T, Id extends string> = T & { $type: Id };

export type BlobRef = {
  $type: "blob";
  ref: { $link: string };
  mimeType: string;
  size: number;
};

/** A thought experiment, empirical paradigm or argument about consciousness. Record key is the argument's slug. */
export type ArgumentRecord = {
  $type: "com.rednessproject.argument";
  name: string;
  kind: "thought-experiment" | "experiment" | "argument";
  /** One of the classic cases the field is built on. */
  foundational?: boolean;
  /** The name is a descriptive label for a generic scenario, not a name used in the literature. */
  scenarioLabel?: boolean;
  /** Who introduced it and when. */
  origin?: RichText;
  /** What it probes, in one sentence. */
  investigates: RichText;
  /** The setup: what happens in the thought experiment, or what the experiment does. */
  scenario?: RichText;
  /** What its author meant it to show. */
  conclusion?: RichText;
  /** The main replies, interpretations or critiques, each naming who made it and when. */
  responses?: RichText[];
  /** Questions it bears on, the most central first. */
  questions: ArgumentQuestionLink[];
  /** Moves it makes on a system. */
  operations?: string[];
  /** Earlier arguments this one depends on. */
  related?: ArgumentRelation[];
  authors?: string[];
  /** Papers that introduced or developed it. */
  papers?: string[];
  createdAt: string;
};

export type ArgumentQuestionLink = {
  /** A com.rednessproject.question record. */
  question: string;
  /** poses: raises or sharpens the question. argues: argues for an answer, given in claim. tests: empirical evidence bearing on it, summarised in claim. */
  role: "poses" | "argues" | "tests";
  /** The answer it argues for, or what the evidence suggests. */
  claim?: string;
};

export type ArgumentRelation = {
  /** The earlier com.rednessproject.argument. */
  argument: string;
  /** reply-to: answers it. variant-of: modifies its setup. tests: an experiment that tests it. */
  relation: "reply-to" | "variant-of" | "tests";
};

/** Plain text with facets that mark ranges as links to records or web pages. Facet offsets are UTF-8 byte offsets into text. */
export type RichText = {
  text: string;
  facets?: Facet[];
};

/** ISO 8601 calendar date at year, month or day precision: YYYY, YYYY-MM or YYYY-MM-DD. */
export type PartialDate = string;

/** An event in the history of a project or organization. Undated when the source gives no date. */
export type TimelineEvent = {
  date?: PartialDate;
  description: RichText;
  /** Page that documents the event. */
  source?: string;
};

/** A link to a person record. */
export type PersonRef = {
  /** A com.rednessproject.person record. */
  person: string;
};

/** A person or group known only by name, with no person record: a tradition, a school, or an author not yet catalogued. */
export type NamedAgent = {
  name: string;
};

/** One person's role in an organization or project. A person with several roles in the same body has several records. Kept as its own record, like a follow, so either side can publish it. Record key is <subject slug>.<person slug>, with a numeric suffix for further roles. */
export type MembershipRecord = {
  $type: "com.rednessproject.membership";
  /** A com.rednessproject.person record. */
  member: string;
  /** A com.rednessproject.organization or com.rednessproject.project record. */
  subject: string;
  /** Order in the subject's roster, as the source lists it. */
  position?: number;
  /** Role as the source states it, e.g. PI (project lead). */
  role?: string;
  /** Section of the roster, e.g. Leadership or Alumni. */
  section?: string;
  /** The person's institution while in this role. */
  institution?: string;
  joined?: PartialDate;
  left?: PartialDate;
  /** The person no longer holds the role. Set with or without a known left date. */
  former?: boolean;
  /** Page the role was found on. */
  source?: string;
  note?: RichText;
  createdAt: string;
};

/** A move that thought experiments make on a system, such as removal or duplication. Record key is the operation's slug. */
export type OperationRecord = {
  $type: "com.rednessproject.operation";
  name: string;
  /** Order in the catalogue. */
  position: number;
  manipulates: RichText;
  createdAt: string;
};

/** A lab, institute, society, funder or funding program. Record key is the organization's slug. Members are membership records that link here. */
export type OrganizationRecord = {
  $type: "com.rednessproject.organization";
  name: string;
  kind?: "lab" | "institute" | "organization" | "program" | "funder";
  /** Host university or parent institution. */
  institution?: string;
  identifiers?: OrganizationIdentifiers;
  /** ROR IDs of the host institutions, most specific first. Set for labs and centres that have no ROR ID of their own. */
  institutionRor?: string[];
  location?: string;
  url?: string;
  description?: RichText;
  founded?: PartialDate;
  timeline?: TimelineEvent[];
  createdAt: string;
};

export type OrganizationIdentifiers = {
  /** The organization's own ROR ID, without the https://ror.org/ prefix, e.g. 03cpe7c52. */
  ror?: string;
};

/** A paper, book or other publication. One record per work, shared by every person, theory, project and argument that cites it. Record key is <first author surname>-<year>-<title words>. */
export type PaperRecord = {
  $type: "com.rednessproject.paper";
  title: string;
  year?: number;
  venue?: string;
  /** DOI in lower case, without the https://doi.org/ prefix. */
  doi?: string;
  /** OpenAlex work ID, e.g. W2995204887. */
  openalex?: string;
  /** Where to read it, when there is no DOI. */
  url?: string;
  /** Authors in byline order, as far as the sources list them. */
  authors?: (Typed<PersonRef, "com.rednessproject.defs#personRef"> | Typed<NamedAgent, "com.rednessproject.defs#namedAgent">)[];
  /** Citation count from OpenAlex at the time of the last enrichment. */
  citedByCount?: number;
  note?: RichText;
  createdAt: string;
};

/** A researcher, philosopher or other thinker. Record key is the person's slug. Roles in labs and projects are membership records; theories and arguments link here from their side. */
export type PersonRecord = {
  $type: "com.rednessproject.person";
  name: string;
  /** Other spellings of the name found in sources, e.g. with middle initials. */
  aliases?: string[];
  /** Free text, e.g. 1912–1954 or c. 470–399 BCE. */
  lifespan?: string;
  /** Curated one-line description of the person. */
  title?: string;
  /** Curated current institution. */
  institution?: string;
  website?: string;
  bio?: RichText;
  /** The person's own ATProto account. Records they publish can be joined to this profile through it. */
  account?: string;
  social?: PersonSocial;
  identifiers?: PersonIdentifiers;
  external?: PersonExternal;
  metrics?: PersonMetrics;
  portrait?: PersonPortrait;
  /** Curated papers, most important first. */
  keyPapers?: string[];
  /** Most-cited works according to OpenAlex, most cited first. */
  mostCitedPapers?: string[];
  createdAt: string;
};

/** Social accounts. Handles are stored without a leading @. */
export type PersonSocial = {
  bluesky?: string;
  x?: string;
  /** user@instance */
  mastodon?: string;
  evidence?: PersonSocialEvidence;
  /** Show the X profile photo when there is no portrait. Checked by hand. */
  useXAvatar?: boolean;
};

/** Why a handle found by web research belongs to this person. */
export type PersonSocialEvidence = {
  note: string;
  confidence: "high" | "medium";
};

export type PersonIdentifiers = {
  /** ORCID iD, e.g. 0000-0002-3892-4087. */
  orcid?: string;
  /** Wikidata item, e.g. Q1080557. */
  wikidata?: string;
  /** OpenAlex author ID, e.g. A5001381023. */
  openalex?: string;
  /** Google Scholar profile ID. */
  googleScholar?: string;
  /** How the Scholar profile was tied to the person: wikidata, orcid, a homepage URL, or web search evidence. */
  googleScholarSource?: string;
  wikipedia?: string;
};

/** Values from Wikidata, OpenAlex and ORCID. The curated fields on the record take precedence. */
export type PersonExternal = {
  /** Wikidata description. */
  description?: string;
  /** Last known institution in OpenAlex. */
  institution?: string;
  /** Official website in Wikidata, else the first homepage in ORCID. */
  website?: string;
};

/** Publication counts from OpenAlex at the time of the last enrichment. */
export type PersonMetrics = {
  works?: number;
  citations?: number;
  hIndex?: number;
  source: "openalex";
};

export type PersonPortrait = {
  image: BlobRef;
  author?: string;
  license?: string;
  /** Page the image was taken from, e.g. its Wikimedia Commons file page. */
  sourcePage?: string;
};

/** What several theories predict about one scenario: whether the system in it would be conscious. Record key is the argument slug. */
export type PredictionRecord = {
  $type: "com.rednessproject.prediction";
  /** The com.rednessproject.argument that poses the scenario. */
  argument: string;
  scenario: string;
  verdicts: PredictionVerdict[];
  createdAt: string;
};

export type PredictionVerdict = {
  /** A com.rednessproject.theory record. */
  theory: string;
  /** Short column label for the theory, e.g. IIT. */
  label: string;
  verdict: "conscious" | "not-conscious" | "conditional";
};

/** A research project, collaboration or initiative. Record key is the project's slug. Members are membership records that link here. */
export type ProjectRecord = {
  $type: "com.rednessproject.project";
  name: string;
  fullName?: string;
  url?: string;
  description?: RichText;
  /** Funders and grant references as stated by the source. Funders with a record are linked by facets. */
  funding?: RichText;
  /** Funding program or umbrella initiative. */
  program?: RichText;
  grants?: ProjectGrant[];
  start?: PartialDate;
  end?: PartialDate;
  status?: "active" | "completed" | "unknown";
  statusNote?: RichText;
  /** Theories the project tests or is built around. */
  theories?: string[];
  timeline?: TimelineEvent[];
  /** Papers the project produced. */
  papers?: string[];
  createdAt: string;
};

export type ProjectGrant = {
  /** Grant number as the funder writes it, e.g. TWCF0389. */
  id: string;
  /** DOI without the https://doi.org/ prefix. */
  doi?: string;
  amountUsd?: number;
  start?: PartialDate;
  end?: PartialDate;
};

/** An open question about consciousness that arguments bear on. Arguments link to questions, not the other way round. Record key is the question's slug. */
export type QuestionRecord = {
  $type: "com.rednessproject.question";
  /** Short name of the problem area, e.g. Qualia and the explanatory gap. */
  title: string;
  /** The question itself. */
  question: RichText;
  /** Order in the catalogue. */
  position: number;
  notes?: RichText[];
  createdAt: string;
};

export type Facet = {
  index: FacetByteSlice;
  features: (Typed<FacetEntity, "com.rednessproject.richtext.facet#entity"> | Typed<FacetLink, "com.rednessproject.richtext.facet#link">)[];
};

/** The text names another record: a person, theory, project, organization, argument or paper. */
export type FacetEntity = {
  uri: string;
};

/** The text is a web address. */
export type FacetLink = {
  uri: string;
};

/** Range of UTF-8 bytes in the text: byteStart inclusive, byteEnd exclusive. */
export type FacetByteSlice = {
  byteStart: number;
  byteEnd: number;
};

/** A theory of consciousness, or a Landscape of Consciousness section that introduces a category (overview) or surveys several views (topic). Record key is the theory's slug. Projects that test it link here from their side. */
export type TheoryRecord = {
  $type: "com.rednessproject.theory";
  /** Name without the authors' possessive prefix. */
  name: string;
  kind: "theory" | "overview" | "topic";
  abbreviation?: string;
  /** The most specific com.rednessproject.theoryCategory: the subcategory when there is one. */
  category?: string;
  summary?: RichText;
  proponents?: (Typed<PersonRef, "com.rednessproject.defs#personRef"> | Typed<NamedAgent, "com.rednessproject.defs#namedAgent">)[];
  keyPapers?: string[];
  /** Pages the entry was compiled from. */
  sources?: string[];
  createdAt: string;
};

/** A category or subcategory of the Landscape of Consciousness taxonomy. Record key is the category's slug; a subcategory's key is <category slug>.<subcategory slug>. */
export type TheoryCategoryRecord = {
  $type: "com.rednessproject.theoryCategory";
  name: string;
  /** Order among its siblings. Top-level categories run from physicalist to nonphysicalist. */
  position: number;
  /** The parent com.rednessproject.theoryCategory, for subcategories. */
  parent?: string;
  createdAt: string;
};

/** Record type of each collection, by its name without the namespace. */
export type RecordTypes = {
  argument: ArgumentRecord;
  membership: MembershipRecord;
  operation: OperationRecord;
  organization: OrganizationRecord;
  paper: PaperRecord;
  person: PersonRecord;
  prediction: PredictionRecord;
  project: ProjectRecord;
  question: QuestionRecord;
  theory: TheoryRecord;
  theoryCategory: TheoryCategoryRecord;
};

export type CollectionName = keyof RecordTypes;
