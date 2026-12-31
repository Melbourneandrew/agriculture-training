import { recipe, type Asset } from "./catalog.ts"
import { canPick, newOrchard, orchardRules, type Orchard } from "./orchard.ts"
import { newSoil, type Soil, type Crop } from "./nutrients.ts"
import type { Setup } from "./setup.ts"
import type { World, Job } from "./world.ts"
type Initial = NonNullable<Setup["firms"][number]["depots"][number]["plots"]>[number]
type Address = { owner: number; site: string; asset: "field" | "orchard"; slot: number }
type Harvest = { tick: number; crop: Crop; quantity: number }
export interface Plot extends Address {
  drainage?: number
  compactionBps?: number
  frostExpires?: number
  moisture: number
  soil: Soil
  orchard: Orchard | null
  history: Harvest[]
  harvests: number
  sample: { tick: number; mineralNGrams: number; moisture: number } | null
}

export function newPlot(address: Address, opening?: Initial): Plot {
  const orchard = address.asset === "orchard" ? newOrchard(opening?.orchard) : null
  return {
    ...address,
    orchard,
    soil: newSoil(opening),
    moisture: opening?.moisture ?? 0,
    history: [],
    harvests: 0,
    sample: null,
  }
}
function existing(owner: number, d: Setup["firms"][number]["depots"][number]) {
  const plots: Plot[] = []
  for (const { asset, count } of d.assets ?? []) {
    if (asset !== "field" && asset !== "orchard") continue
    for (let slot = 0; slot < count; slot++) {
      const input = d.plots?.find((x) => x.asset === asset && x.slot === slot)
      const orchard = { ageTicks: orchardRules.fullAgeTicks, ...input?.orchard }
      plots.push(newPlot({ owner, site: d.site, asset, slot }, { ...input, asset, slot, orchard }))
    }
  }
  return plots
}
export function createPlots(setup: Setup): Plot[] {
  return setup.firms.flatMap((f, i) => f.depots.flatMap((d) => existing(i, d)))
}

export function plotAt(w: World, owner: number, site: string, asset: Asset, slot: number) {
  return w.plots.find(
    (p) => p.owner === owner && p.site === site && p.asset === asset && p.slot === slot,
  )
}
export function plotFor(w: World, j: Job) {
  return plotAt(w, j.owner, j.site, recipe(j.recipe).asset, j.slot)
}
export function ready(w: World, owner: number, site: string, slot: number) {
  const o = plotAt(w, owner, site, "orchard", slot)?.orchard
  return !!o && canPick(o)
}
export function observations(w: World, owner: number) {
  return w.plots
    .filter((p) => p.owner === owner)
    .map((p) => ({
      site: p.site,
      slot: p.slot,
      asset: p.asset,
      history: p.history,
      harvests: p.harvests,
      sample: p.sample,
      orchard: p.orchard
        ? {
            ageTicks: p.orchard.ageTicks,
            recoveryTicks: p.orchard.recoveryTicks,
            biologicallyReady: canPick(p.orchard),
          }
        : null,
    }))
}
