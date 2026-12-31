// Synthetic nitrogen subledger in integer grams per plot. It partitions material
// already accounted for in the gross wet mass budget. It adds no second product.
import { recipe } from "./catalog.ts"
import type { Job } from "./world.ts"

export const soilRules = {
  openingMineralNGrams: 3200,
  openingOrganicNGrams: 1000,
  fertilizerCentsPerGram: 2,
  sampleCents: 35,
  mineralizationDenominator: 4000,
  historyLimit: 8,
  crops: {
    cereal: { demand: 2800, exportedPerUnit: 14, fixationBps: 0 },
    pulse: { demand: 3000, exportedPerUnit: 28, fixationBps: 8000 },
    picking: { demand: 120, exportedPerUnit: 2, fixationBps: 0 },
  },
  units:
    "Demand, export and nitrogen pools use grams per plot. Coefficients are illustrative. Fixation is a fraction of water-supported demand.",
} as const
export type Crop = keyof typeof soilRules.crops
export function cropName(j: Job): Crop | undefined {
  if (j.recipe === "cereal" || j.recipe === "pulse" || j.recipe === "picking") return j.recipe
  return undefined
}

type Flows = {
  purchased: number
  mineralized: number
  absorbed: number
  fixed: number
  exported: number
  returned: number
  leached?: number
}
export function zeroFlows(): Flows {
  return { purchased: 0, mineralized: 0, absorbed: 0, fixed: 0, exported: 0, returned: 0 }
}

export function newSoil(start?: { mineralNGrams?: number; organicNGrams?: number }) {
  return {
    mineralNGrams: start?.mineralNGrams ?? soilRules.openingMineralNGrams,
    organicNGrams: start?.organicNGrams ?? soilRules.openingOrganicNGrams,
    cropNGrams: 0,
    cropFixedGrams: 0,
    releaseCarry: 0,
    flow: zeroFlows(),
  }
}
export type Soil = ReturnType<typeof newSoil>

// Fixed-point remainder avoids permanently rounding small releases to zero.
export function mineralize(s: Soil, wet: boolean) {
  if (!wet) return
  const scaled = s.releaseCarry + s.organicNGrams
  const n = Math.floor(scaled / soilRules.mineralizationDenominator)
  s.releaseCarry = scaled % soilRules.mineralizationDenominator
  s.organicNGrams -= n
  s.mineralNGrams += n
  s.flow.mineralized += n
}

// One well-mixed store. Excess water is a transport proxy, not a measured
// groundwater flux. Round down once per plot and tick, after combining runoff.
export function nitrogenExport(
  available: number,
  drainage: number,
  capacity: number,
  mobilityBps: number,
) {
  if (!drainage || !mobilityBps) return 0
  return Math.floor(available * (mobilityBps / 10000) * (drainage / (capacity + drainage)))
}

export function leach(s: Soil, drainage: number, capacity: number, mobilityBps: number) {
  const grams = nitrogenExport(s.mineralNGrams, drainage, capacity, mobilityBps)
  if (!grams) return
  s.mineralNGrams -= grams
  s.flow.leached = grams
}

export function nutrition(s: Soil, j: Job, crop: Crop, tick: number) {
  const duration = recipe(crop).ticks
  const elapsed = duration - (j.due - tick) + 1
  const { demand, fixationBps } = soilRules.crops[crop]
  const satisfaction = j.demand > 0 ? Math.min(1, j.actual / j.demand) : 0
  const target = Math.floor(((demand * elapsed) / duration) * satisfaction)
  // Missed uptake windows cannot all be recovered on the final interval.
  const capacity =
    Math.floor((demand * elapsed) / duration) - Math.floor((demand * (elapsed - 1)) / duration)
  const deficit = Math.min(capacity, Math.max(0, target - s.cropNGrams))
  const fixed = Math.min(
    deficit,
    Math.max(0, Math.floor((target * fixationBps) / 10000) - s.cropFixedGrams),
  )
  const absorbed = Math.min(s.mineralNGrams, deficit - fixed)
  s.mineralNGrams -= absorbed
  s.cropFixedGrams += fixed
  s.cropNGrams += fixed + absorbed
  s.flow.absorbed += absorbed
  s.flow.fixed += fixed
}

export function returnResidue(s: Soil, crop: Crop, units: number) {
  const exported = units * soilRules.crops[crop].exportedPerUnit
  const returned = s.cropNGrams - exported
  s.flow.exported = exported
  s.flow.returned = returned
  s.organicNGrams += returned
  s.cropNGrams = 0
  s.cropFixedGrams = 0
}

function natural(n: number) {
  return Number.isSafeInteger(n) && n >= 0
}
function validPools(s: Soil) {
  return (
    [
      s.cropNGrams,
      s.cropFixedGrams,
      s.mineralNGrams,
      s.organicNGrams,
      s.releaseCarry,
      ...Object.values(s.flow),
    ].every(natural) &&
    s.releaseCarry < soilRules.mineralizationDenominator &&
    s.cropFixedGrams <= s.cropNGrams
  )
}

// A dry interval carries its remainder unchanged. A moist interval
// releases from the opening organic pool, before any harvest residues.
function validRelease(prior: Soil, next: Soil) {
  const scaled = next.flow.mineralized * soilRules.mineralizationDenominator + next.releaseCarry
  return scaled === prior.releaseCarry || scaled === prior.releaseCarry + prior.organicNGrams
}

export function balancedSoil(prior: Soil, next: Soil) {
  const f = next.flow
  return (
    validPools(next) &&
    validRelease(prior, next) &&
    next.cropFixedGrams === (next.cropNGrams === 0 ? 0 : prior.cropFixedGrams + f.fixed) &&
    prior.mineralNGrams + f.purchased + f.mineralized ===
      next.mineralNGrams + f.absorbed + (f.leached ?? 0) &&
    prior.organicNGrams + f.returned === next.organicNGrams + f.mineralized &&
    prior.cropNGrams + f.absorbed + f.fixed === next.cropNGrams + f.returned + f.exported
  )
}
