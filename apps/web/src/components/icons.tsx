// One place that decides which Lucide icon stands for each kind of thing.
import {
  Atom,
  Brain,
  Building2,
  Cloud,
  Columns2,
  Combine,
  Cpu,
  Eye,
  FileText,
  FlaskConical,
  Fingerprint,
  Glasses,
  Hand,
  HandCoins,
  Hourglass,
  Layers,
  Lightbulb,
  MessageCircleQuestion,
  MessagesSquare,
  Microscope,
  Orbit,
  Palette,
  PawPrint,
  Puzzle,
  Scale,
  ScanEye,
  Sparkles,
  Swords,
  TestTubes,
  User,
  Users,
  Waypoints,
  Workflow,
  Zap,
  type LucideIcon,
} from "lucide-react";

import type { EntityKind } from "../lib/search";

export const ENTITY_ICON: Record<EntityKind, LucideIcon> = {
  theory: Lightbulb,
  person: User,
  project: FlaskConical,
  lab: Building2,
  question: MessageCircleQuestion,
  argument: Puzzle,
};

export const PAPER_ICON = FileText;

const LAB_KIND_ICON: Record<string, LucideIcon> = {
  lab: Microscope,
  institute: Building2,
  organization: Users,
  funder: HandCoins,
  program: Layers,
};

export const labKindIcon = (kind?: string | null): LucideIcon =>
  LAB_KIND_ICON[kind ?? ""] ?? Building2;

// Landscape of Consciousness top-level categories.
const THEORY_CATEGORY_ICON: Record<string, LucideIcon> = {
  Materialism: Brain,
  "Non-Reductive Physicalism": Layers,
  "Quantum & Dimensions": Atom,
  Information: Waypoints,
  Panpsychisms: Sparkles,
  "Neutral Monism": Scale,
  Dualisms: Columns2,
  Idealisms: Cloud,
  Phenomenology: Eye,
  "Anomalous & Altered States": Orbit,
  Challenge: Swords,
};

export const theoryCategoryIcon = (category?: string | null): LucideIcon =>
  THEORY_CATEGORY_ICON[category ?? ""] ?? Lightbulb;

// Questions, keyed by record key.
const QUESTION_ICON: Record<string, LucideIcon> = {
  "qualia-and-the-explanatory-gap": Palette,
  "functionalism-computation-and-artificial-consciousness": Cpu,
  "causal-structure-and-the-scientific-testability-of-consciousness": Workflow,
  "personal-identity-and-continuity-of-consciousness": Fingerprint,
  "unity-boundaries-and-the-combination-problem": Combine,
  "private-language-other-minds-and-intersubjectivity": MessagesSquare,
  "consciousness-perception-and-reality": Glasses,
  "consciousness-introspection-and-cognitive-access": ScanEye,
  "temporality-and-the-stream-of-consciousness": Hourglass,
  "mental-causation-agency-and-free-will": Zap,
  "embodiment-and-the-boundaries-of-the-mind": Hand,
  "the-distribution-of-consciousness": PawPrint,
};

export const questionIcon = (id?: string): LucideIcon =>
  QUESTION_ICON[id ?? ""] ?? MessageCircleQuestion;

/** Empirical paradigms get a test-tube; thought experiments their question's icon. */
export const argumentIcon = (a?: {
  kind: string;
  questions: { id: string }[];
}): LucideIcon =>
  a?.kind === "experiment" ? TestTubes : questionIcon(a?.questions[0]?.id);
