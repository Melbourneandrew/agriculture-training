import { recipe, type Action } from "./catalog.ts"
import { draw } from "./core/kernel.ts"
import { payment, type Firm, type World, type Job } from "./world.ts"

function outdoor(j: Job): boolean {
  return j.recipe === "cereal" || j.recipe === "picking"
}

// Synthetic store in model water units. The crop-response form is inspired by FAO 56.
// Calendar, demand, soil capacity and response coefficients are illustrative.
export function grow(w: World, j: Job): void {
  if (!outdoor(j)) return
  const r = recipe(j.recipe)
  const stage = 1 - (j.due - w.tick) / r.ticks
  const canopy = 0.6 + 0.7 * Math.sin(Math.PI * stage)
  const need = (canopy * (w.climate.heat ? 1.6 : 1) * 1.2 * r.water) / r.ticks
  const available = Math.min(r.water, j.moisture + w.climate.rain * r.water * 0.004)
  const fraction = Math.min(1, available / (0.45 * r.water))
  const actual = Math.min(available, fraction * need)
  j.demand += need
  j.actual += actual
  j.moisture = available - actual
}

export function tend(
  w: World,
  f: Firm,
  a: Extract<Action, { type: "irrigate" | "inspect" }>,
): string | undefined {
  const job = w.jobs.find((j) => j.id === a.job && j.owner === f.seat)
  if (!job || !outdoor(job)) return "unknown outdoor crop"
  const n = a.type === "irrigate" ? a.quantity : 0
  const fee = n ? n * 15 : 25
  if (w.water < n || f.cash < fee) return "insufficient water or cash"
  const cap = recipe(job.recipe).water
  payment(w, f, fee)
  w.water -= n
  if (n) {
    const delivered = Math.min(n * 0.85, cap - job.moisture)
    job.moisture += delivered
    w.events.push({
      seat: f.seat,
      kind: "pump",
      job: job.id,
      withdrawn: n,
      delivered,
      loss: n - delivered,
      fee,
    })
  } else {
    const noise = (draw(w, "probe/" + String(job.id)) - 0.5) * 0.1 * cap
    job.reading = {
      tick: w.tick,
      moisture: Math.round(Math.max(0, Math.min(cap, job.moisture + noise)) * 10) / 10,
    }
    w.events.push({ seat: f.seat, kind: "measurement", job: job.id, ...job.reading, fee })
  }
  return undefined
}
