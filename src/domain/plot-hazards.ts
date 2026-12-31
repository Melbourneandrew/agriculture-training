import { recipe, type Action } from "./catalog.ts"
import { hailDamage } from "./hail.ts"
import { bloomExpiry, orchardRules } from "./orchard.ts"
import type { Plot } from "./plot-state.ts"
import { calendar } from "./calendar.ts"
import type { Job, World } from "./world.ts"

export const maxHarvestDelay = 12
export const wetThreshold = 0.9

export function policyIssue(w: World, a: Extract<Action, { type: "start" }>) {
  if (!a.harvestPolicy) return
  if (recipe(a.recipe).asset !== "field") return "harvest policy requires a field"
  if (w.initial.setup.agronomy?.compactionBps === undefined) return "trafficability disabled"
  return undefined
}

function eligibleForFrost(p: Plot, expiry: number) {
  // Picking clears the injury, but the same bloom may still be open.
  const picked = p.history.at(-1)
  if (picked && picked.tick > expiry - orchardRules.yearTicks) return false
  return p.orchard && p.frostExpires === undefined && p.orchard.ageTicks >= orchardRules.firstAgeTicks
}
export function bloomExposure(w: World, p: Plot) {
  if (p.frostExpires !== undefined && w.tick >= p.frostExpires) delete p.frostExpires
  const c = w.initial.setup.agronomy
  if (!c?.frostLossBps || w.climate.episode !== "frost") return
  const { day, quarter } = calendar(w)
  const expiry = bloomExpiry(day, quarter, w.tick, c.bloomStartDay ?? 100, c.bloomDays ?? 7)
  if (expiry === undefined || !eligibleForFrost(p, expiry)) return
  p.frostExpires = expiry
  w.events.push({ kind: "bloomFrost", asset: p.asset, seat: p.owner, site: p.site, slot: p.slot })
}

export function cropExposure(w: World, j: Job) {
  if (!w.initial.setup.climate?.hailFronts) return
  const loss = hailDamage(w, j.site)
  if (!loss) return
  const retained = 10000 - (j.hailLossBps ?? 0)
  j.hailLossBps = 10000 - Math.round((retained * (10000 - loss)) / 10000)
  w.events.push({ kind: "cropHail", seat: j.owner, site: j.site, job: j.id, slot: j.slot })
}

// A waiting job keeps custody of its water and equipment reservation. It
// transpires at the final stage without extra machine wear or extra uptake.
export function delayHarvest(w: World, j: Job) {
  if (j.harvestPolicy !== "wait" || j.due !== w.tick + 1) return false
  const delay = j.harvestDelay ?? 0
  if (delay >= maxHarvestDelay || j.moisture <= wetThreshold * recipe(j.recipe).water) return false
  j.due++
  j.harvestDelay = delay + 1
  w.events.push({ kind: "harvestDelay", seat: j.owner, site: j.site, job: j.id, due: j.due })
  return true
}

// Only the *next* crop on the same plot bears the penalty, even after fallow.
// Passing on wet ground today replaces any previous one-crop exposure.
function traffic(w: World, p: Plot, j: Job) {
  const loss = w.initial.setup.agronomy?.compactionBps
  if (p.asset !== "field" || loss === undefined) return
  delete p.compactionBps
  if (p.moisture <= wetThreshold * recipe(j.recipe).water) return
  if (loss) p.compactionBps = loss
  w.events.push({
    kind: "wetHarvest",
    asset: p.asset,
    seat: p.owner,
    site: p.site,
    slot: p.slot,
    job: j.id,
    delayTicks: j.harvestDelay ?? 0,
  })
}

export function fieldRetention(w: World, p: Plot, j: Job) {
  const frost = p.frostExpires !== undefined ? (w.initial.setup.agronomy?.frostLossBps ?? 0) : 0
  const compaction = p.compactionBps ?? 0
  traffic(w, p, j)
  delete p.frostExpires
  return (1 - frost / 10000) * (1 - compaction / 10000) * (1 - (j.hailLossBps ?? 0) / 10000)
}

// The legacy cereal shock occurs at a boundary. A harvest delay does not
// change the original growing interval used by this policy scenario.
export function cerealRetention(w: World, j: Job) {
  const t = w.initial.setup.office
  if (!t || j.recipe !== "cereal") return 1
  const due = j.due - (j.harvestDelay ?? 0)
  return due - recipe(j.recipe).ticks < t.hailTick && due > t.hailTick
    ? (10000 - t.hailLossBps) / 10000
    : 1
}
