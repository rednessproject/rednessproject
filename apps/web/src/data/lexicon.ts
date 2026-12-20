// Record types for the com.rednessproject lexicons in atproto/lexicons.
// The types are generated into lexicon.gen.ts (`yarn atproto:types`); this
// file only names parts of them that the app uses on their own.
import type {
  ArgumentQuestionLink,
  ArgumentRecord,
  ArgumentRelation,
  Facet,
  PredictionVerdict,
  TheoryRecord,
} from "./lexicon.gen";

export * from "./lexicon.gen";

export type FacetFeature = Facet["features"][number];
export type AgentRef = NonNullable<TheoryRecord["proponents"]>[number];
export type TheoryKind = TheoryRecord["kind"];
export type ArgumentKind = ArgumentRecord["kind"];
export type QuestionRole = ArgumentQuestionLink["role"];
export type Relation = ArgumentRelation["relation"];
export type Verdict = PredictionVerdict["verdict"];
