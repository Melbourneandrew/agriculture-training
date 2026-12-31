import { hoursPerTick, minutesPerTick, ticksPerDay, daysPerYear } from "./calendar.ts"
import { deliveryBps } from "./hydrology.ts"
import { applications } from "./software/registry.ts"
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
function storageTerms(setup: Setup) {
  const chain = setup.commerce?.coldChain
  if (!chain) return null
  const { good, coldDeciC, ambientDeciC, responseBps, rejectDeciCHours } = chain
  return { good, coldDeciC, ambientDeciC, responseBps, rejectDeciCHours }
}
export function publicCatalog(setup: Setup) {
  const { sites, routes } = setup
  const examples = examplesFor(setup)
  return structuredClone({
    ...catalog,
    clock: { hoursPerTick, minutesPerTick, ticksPerDay, daysPerYear },
    waterRules: {
      deliveryBps: deliveryBps(setup.water),
      seasonTicks: setup.water.rights?.seasonTicks ?? null,
    },
    financeRules,
    applications: applications(setup),
    farmOffice:
      "Call office_open with an application ID in app. Use office_document for Markdown and office_submit for a signed command. All apps share the seat's plan.",
    ...(setup.agronomy
      ? {
          agronomy: setup.agronomy,
          harvestPolicy:
            "With compaction enabled, choose wait or proceed on field starts. Waiting postpones harvest up to 12 ticks above 90% moisture. Wet passage affects the next crop. Bloom defaults to day 100 for seven days.",
        }
      : {}),
    ...(setup.commerce
      ? {
          commerceRules:
            "Washouts may interrupt loaded routes. Temperature exposure can lead to rejection. Current market depth affects bids.",
          saturationBpsAtCapacity: setup.commerce.saturationBpsAtCapacity ?? null,
          coldChain: storageTerms(setup),
        }
      : {}),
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
