# Review of /questions

Based on the data that feeds the page (`atproto/records/com.rednessproject.proposition`, `propositionCategory`, `operation`, `prediction`) and `apps/web/src/routes/questions.tsx` in the working tree, not the deployed build. Suggested citations marked (verify) are from memory and need checking before they go in.

The catalogue is broad: 176 entries in 12 categories, with the operations table as a second index. The biggest gaps are that a detail page doesn't say what happens in the thought experiment, entries aren't linked to each other, and about half have no source. Below in priority order.

## 1. Fix the zombie prediction

`prediction/philosophical-zombies.json` marks Functionalism, IIT and Biological naturalism all as "Not conscious". The scenario is a physical duplicate of a human. All three theories say such a duplicate is conscious (that is why they deny zombies are possible), so all three should be "Conscious". As it stands the panel says the opposite of what the theories hold, and the result is true by definition anyway.

## 2. Make questions their own records and link arguments to them

Today each entry belongs to exactly one category, but many entries bear on several problems. Split-brain cases bear on unity, personal identity and introspective access. The Unfolding Argument bears on testability and on whether causal structure matters beyond behaviour. Mary's Room bears on the explanatory gap and on physicalism. The single category hides these links, and it is why the experiments ended up in their own bucket.

The categories already have central questions, so promote those to a `com.rednessproject.question` collection and link each argument to several questions. Each question has many arguments, so the relation is many-to-many. Following the repo's rule that a relation is stored once, store it on the argument:

```json
"questions": [
  { "question": "at://…/question/physical-description-exhausts-experience", "role": "argues-no" },
  { "question": "at://…/question/is-physicalism-true", "role": "argues-no" }
]
```

`role` says what the argument does to the question: `poses`, `argues-yes`, `argues-no`, `tests` (for empirical paradigms) or `complicates`. Without it, the link only says that two things are related.

Consequences:

- A question page lists its arguments grouped by role, so the arguments on each side are visible together. The list page can still group arguments by question; an argument then appears under each question it bears on.
- Questions can nest (`parent`). "Can computation be conscious?" sits under "Does consciousness depend on function, substrate or causal structure?" This replaces the flat 12 categories without losing them.
- Theories can take positions on questions as well as on scenarios. The current predictions are a special case of this, and this gives a theory comparison along a second dimension.
- Naming gets clearer. The collection is called `proposition` and the page "Questions & arguments", but almost every entry is an argument or a paradigm. With questions in their own collection, the existing one can be renamed `argument`.
- The operations table (section 9) is already a second classification that doesn't follow the categories. This change gives the questions the same many-to-many treatment.

The work is in curation rather than code. The 12 category questions are a starting set. Keep the list of questions short and curated, or it becomes one question per argument.

## 3. Say what happens in each thought experiment

A detail page has a name, an origin and a one-line "investigates" question. Mary's Room never says that Mary is a colour scientist raised in a black-and-white room who then sees red. Add three rich-text fields to the proposition lexicon:

- `scenario`: the setup in 2-4 sentences.
- `conclusion`: what the author meant it to show.
- `responses`: the main replies, each linked to a person and paper (e.g. the ability hypothesis and the phenomenal concept strategy for Mary).

This change adds the most value, and the 37 foundational entries are the place to start.

## 4. Link arguments to each other

Section 2 links arguments to questions. Arguments also relate to each other directly. The only link between entries is "Related foundational cases", which lists the foundational entries in the same category. Many entries have a direct relation that the page doesn't show:

| Relation          | Examples already in the data                                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| reply to          | Systems / Robot / Brain Simulator Reply, Chinese Gym → Chinese Room                                                                                                                        |
| variant of        | Fading Qualia, Dancing Qualia → Gradual Neuron Replacement; Inverted Earth → Inverted Spectrum; Superblindsight → Blindsight; Synaptic Disconnection During Replay → Brain Activity Replay |
| empirical test of | Restored sight → Molyneux's Problem; Split-brain experiments → Split-Brain Consciousness; Sensory substitution → Tactile Television                                                        |
| same case         | The Steam Whistle and The Epiphenomenal Consciousness (both Huxley 1874): merge them                                                                                                       |

A `related: [{ proposition, relation }]` field would cover this. Its backlinks also give each page a "Responses to this" list.

## 5. Spread the empirical paradigms across the questions

Category 12 groups 34 entries by kind (real experiments) instead of by the aspect of consciousness they bear on, which contradicts the page subtitle. With section 2 this category goes away. Each experiment links to the questions it `tests`: Libet to mental causation, rubber hand and body swap to embodiment, Sperling and no-report to introspection and access, split-brain to unity. The `kind` field already lets the list filter or mark experiments.

These entries also have no origin at all. Candidates (verify): Blindsight, Weiskrantz et al. 1974; Binocular rivalry, Wheatstone 1838; Rubber hand, Botvinick & Cohen 1998; Libet et al. 1983; Sperling 1960; Change blindness, Rensink et al. 1997; Invisible Gorilla, Simons & Chabris 1999; Attentional blink, Raymond, Shapiro & Arnell 1992; CFS, Tsuchiya & Koch 2005; Motion-induced blindness, Bonneh et al. 2001; McGurk & MacDonald 1976; Out-of-body illusion, Ehrsson 2007 and Lenggenhager et al. 2007; Body swap, Petkova & Ehrsson 2008; Sensory substitution, Bach-y-Rita et al. 1969; Covert consciousness, Owen et al. 2006; PCI, Casali et al. 2013; No-report paradigms, Tsuchiya et al. 2015; Restored sight, Held et al. 2011.

## 6. Fill in sources

98 of 176 entries have no paper and 57 have no author. Nine foundational entries have no paper: Allegory of the Cave, Binocular rivalry, Blindsight, Brain Fission, Collatability of Experience, Gradual Neuron Replacement, Molyneux's Problem, Ship of Theseus, Split-Brain Consciousness.

60 origins have no date, and about 30 name a literature rather than a source ("Computationalist literature", "Panpsychism literature"). Several of these have a citable origin (verify):

- Philosophical Zombies, "earlier antecedents": Robert Kirk 1974 introduced the term.
- Perfect Pain Actor / Perfect Pain Suppressor: Putnam, "Brains and Behavior", 1963 (super-Spartans).
- Spatially Distributed Brain, Gradually Disconnecting a Brain, Paper-and-Pencil Computation: Arnold Zuboff, "The Story of a Brain", 1981; Hofstadter's "A Conversation with Einstein's Brain", 1981.
- Temporally Scattered Brain: Greg Egan's dust theory, _Permutation City_, 1994.
- Brain-State Transfer: Bernard Williams, "The Self and the Future", 1970.
- Undetectable Qualia Change: Dennett, "Quining Qualia", 1988.
- The Slicing Problem, "2022": Gómez-Emilsson & Percy 2022.
- Evolution of Epiphenomenal Qualia: William James, "Are We Automata?", 1879.
- Boltzmann Brain: Albrecht & Sorbo 2004; Dyson, Kleban & Susskind 2002.
- Thinking Animal: Olson, _The Human Animal_, 1997.
- Micro-Experiential Zombies: Goff 2009.
- Reconstructed Self After Death: van Inwagen, "The Possibility of Resurrection", 1978.

Where no single source exists, say so in the origin instead of naming a literature ("Scenario label; no single originating text").

## 7. Show that some names are scenario labels

About 25 names ("The Slowed Brain", "The Sleeping Self", "The Telekinetic Mind", "The Consciousness Switch") are labels for a generic scenario, not names used in the literature. On the page they look as established as Mary's Room, so a reader may search for "The Slowed Brain" and find nothing. Mark them with a flag such as `canonicalName: false` and show a small note, or rename them descriptively ("Slowing down a brain's processing"). Naming is also inconsistent: experiments use sentence case and thought experiments use title case, and some names have an extra article ("The Epiphenomenal Consciousness").

## 8. Add missing cases

Relevant and well known, but missing:

- Levine's explanatory gap, 1983 (the category is named after it).
- Dennett's RoboMary, 2007, and the blue-banana reply to Mary, 1991.
- Bernard Williams, "The Self and the Future", 1970.
- Block's "Harder Problem of Consciousness" (Commander Data), 2002.
- Schwitzgebel, "If Materialism Is True, the United States Is Probably Conscious", 2015.
- Unger's problem of the many, 1980 (unity and boundaries).
- Wigner's friend, 1961 (consciousness and quantum measurement; no entry covers it yet).
- Schneider's AI Consciousness Test and chip test, 2017-2019, and the gaming problem for LLMs (Birch & Andrews, 2023-24).
- Empirical: Cogitate adversarial collaboration (IIT vs GNWT, 2023-25; the project is already in the database), cutaneous rabbit (Geldard & Sherrick 1972), Wegner & Wheatley's "I Spy", 1999, choice blindness (Johansson & Hall 2005), hydranencephaly (Merker 2007), aphantasia (Zeman et al. 2015), synaesthesia.

There is also no category for which systems are conscious: animals (Birch's sentience candidates, insects, octopuses), infants, brain organoids, disorders of consciousness, AI. These cases are now central to the field and are currently spread across other categories or absent.

## 9. Expand predictions and operations

- 7 of 176 entries have predictions, all with the same three theories. Adding GNWT, HOT, recurrent processing, predictive processing, illusionism and panpsychism, which the database already has, would make the panel a way to compare theories. Candidate scenarios: Chinese Room, Blockhead, split brain, Swampman, Teletransportation, Superblindsight, Phenomenal Overflow, Inverted Spectrum.
- Only 28 of 176 entries are linked to an operation, because an operation lists two examples. Store the operation on the proposition (`operations: [...]`) and tag every entry. Five examples in the table don't link to their entry: "Extended mind", "Split brain", "private language", "Neural replay", "Distributed brain".
- The causal-structure category has no central question, so under section 2 it would have no question record. It could be "Can a theory of consciousness be tested when systems with identical behaviour can differ in causal structure?"

## 10. Small page changes

- Filters: add kind (thought experiment / empirical) and operation next to "Foundational only". Clicking an operation would then filter the list.
- Collatability of Experience (Kleiner 2020) is marked foundational. Check that this is the right source and that it belongs on the same level as Beetle in a Box.
