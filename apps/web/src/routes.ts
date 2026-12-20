import { index, type RouteConfig, route } from "@react-router/dev/routes";

import { PAGE_SEGMENT as P } from "./data/ids";

// Each page module re-exports one component from src/routes as its default.
// Record pages use the segments in data/ids.ts, which react-router.config.ts
// also reads to prerender them.
export default [
  index("pages/home.tsx"),
  route(P.theory, "pages/theories.tsx"),
  route(`${P.theory}/:id`, "pages/theory.tsx"),
  route(P.question, "pages/questions.tsx"),
  route(`${P.question}/:id`, "pages/question.tsx"),
  route(`${P.argument}/:id`, "pages/argument.tsx"),
  route(P.person, "pages/people.tsx"),
  route(`${P.person}/:id`, "pages/person.tsx"),
  route(P.project, "pages/projects.tsx"),
  route(`${P.project}/:id`, "pages/project.tsx"),
  route(P.organization, "pages/labs.tsx"),
  route(`${P.organization}/:id`, "pages/lab.tsx"),
] satisfies RouteConfig;
