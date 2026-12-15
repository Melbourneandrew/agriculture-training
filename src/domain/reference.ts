import { unitGrams, boundaryGrams } from "./materials.ts"
import { fleetRules } from "./fleet-rules.ts"
import { equipmentRules } from "./equipment.ts"
import { orchardRules } from "./orchard.ts"
import { soilRules } from "./nutrients.ts"
import type { Setup } from "./setup.ts"
import { terms } from "./terms.ts"
import { financeRules } from "./finance.ts"
import { catalog } from "./catalog.ts"
function examplesFor(setup: Setup) {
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
  const contract = setup.futures?.[0]
  if (contract)
    examples.push({
      type: "future",
      contract: contract.id,
      side: "long",
      quantity: 1,
      limit: Math.floor((contract.floorCents + contract.capCents) / 2),
    })
  return examples
}
export function publicCatalog(setup: Setup) {
  const { sites, routes } = setup
  const examples = examplesFor(setup)
  return structuredClone({
    ...catalog,
    financeRules,
    farmOffice: setup.office
      ? "Use office_open to inspect coverage, equipment and filing forms. Read records using office_document. office_submit queues a signed plan for this tick."
      : "disabled",
    fertilizerSource: setup.fertilizerSource ?? "direct",
    fertilizer:
      "One 400 g inventory unit contains 100 g N. In inventory worlds fertilize must consume whole units at the plot depot. In direct worlds it costs 2 cents per g N.",
    futures: setup.futures ?? [],
    indexGoods: (setup.indices ?? []).map((i) => i.good),
    clearing:
      "Spot clears first. One future order per contract per seat and tick, quantity in underlying units. Long or short closes opposing exposure first. Maximum loss is locked until offset or expiry. Daily marks and final cash payout use an independent bounded index. No physical delivery.",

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
