// Hand-curated corrections for in-text mention detection (facets.ts).
// Keys are "<collection name>/<rkey>", e.g. "argument/philosophical-zombies".

/** Extra names a record goes by in prose. Matched case-insensitively. */
export const extraSurfaces: Record<string, string[]> = {
  "organization/templeton-world-charity-foundation": ["TWCF"],
  "organization/nyu-center-for-mind-brain-and-consciousness": [
    "Center for Mind, Brain and Consciousness",
  ],
  "argument/philosophical-zombies": [
    "zombies",
    "zombie",
    "zombie argument",
    "p-zombies",
  ],
  "argument/gradual-neuron-replacement": ["neuron replacement"],
  "argument/the-epiphenomenal-consciousness": [
    "steam whistle",
    "epiphenomenal consciousness",
  ],
  "argument/teletransportation-paradox": ["teletransportation"],
  "argument/what-is-it-like-to-be-a-bat": [
    "Nagel's bat",
    "What is it like to be a bat",
  ],
  "argument/chinese-room": ["Chinese Room argument"],
  "argument/the-meta-problem-of-consciousness": ["meta-problem"],
  "argument/marys-room": ["Mary's Room argument", "knowledge argument"],
  "argument/split-brain-experiments": [
    "split-brain patients",
    "split-brain studies",
  ],
  "theory/list-s-many-worlds-theory-of-consciousness": [
    "many-worlds theory of consciousness",
  ],
};

/** Names that are too generic to link anywhere. Compared case-insensitively. */
export const blockedSurfaces: string[] = [
  // Project names that are ordinary words.
  "Experience",
  "Conscious",
  // Theory names that are also the general concept or a whole category.
  "Theory of Mind",
  "Theory of Everything",
  "Non-Reductive Physicalism",
];

/** Surfaces never to link inside one record's text. */
export const blockedInRecord: Record<string, string[]> = {
  // Anil Seth's 2022 book, not Nozick's thought experiment.
  "project/erc-xspect": ["The Experience Machine"],
  // The phenomenal world in general, not the thought experiment.
  "theory/globus-s-quantum-thermofield-brain-dynamics": ["phenomenal world"],
  // Goff's argument about combining subjects, not the anti-materialist one.
  "argument/the-hundred-feelings": ["conceivability argument"],
};
