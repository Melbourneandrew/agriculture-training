import { unitGrams, boundaryGrams } from "./materials.ts"
import { fleetRules } from "./fleet-rules.ts"
import { equipmentRules } from "./equipment.ts"
import { orchardRules } from "./orchard.ts"
import { soilRules } from "./nutrients.ts"
import type { Setup } from "./setup.ts"
import { terms } from "./terms.ts"
import { financeRules } from "./finance.ts"
import { catalog } from "./catalog.ts"
export function publicCatalog(setup: Setup) {
  const { sites, routes } = setup
  const origin = routes[0]?.from ?? sites[0]?.id
  const destination = routes[0]?.to
  const examples = catalog.examples.flatMap<unknown>((a) => {
    if ((a.type === "ship" || a.type === "reposition") && !destination) return []
    if (!a.site) return [a]
    return [
      {
        ...a,
        site: a.site === "city" ? (destination ?? origin) : origin,
        ...(a.type === "ship" || a.type === "reposition" ? { to: destination } : {}),
      },
    ]
  })
  return structuredClone({
    ...catalog,
    financeRules,
    unitGrams,
    boundaryGrams,
    fleetRules,
    equipmentRules,
    orchardRules,
    soilRules,
    finance: terms(setup),
    examples,
    sites: sites.map((s) => s.id),
    locations: sites,
    routes,
  })
}
