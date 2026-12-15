// Supported headless API. Domain mutations stay private to one step.
export { createWorld, initialize, materialize } from "./domain/opening.ts"
export { advance, parsePlan, RuleError } from "./domain/step.ts"
export { observe, visibleEvents } from "./domain/views.ts"
export {
  classic,
  decodeStart,
  decodeManifest,
  worldSchema,
  type Manifest,
  InvalidSetup,
} from "./domain/setup.ts"
export { publicCatalog } from "./domain/reference.ts"
export { rulesVersion, scenarioSchema, type Scenario, type Action, type Plan } from "./domain/catalog.ts"
export type { World } from "./domain/world.ts"
export { replay } from "./domain/replay.ts"
export { officeScreen, officeDocument, pages } from "./domain/office/screens.ts"
export type { Page } from "./domain/office/types.ts"
