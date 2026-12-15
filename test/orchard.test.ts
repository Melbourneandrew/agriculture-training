import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { readWorld } from "../scripts/definition.ts"
import { advance, materialize } from "../src/engine.ts"
import { verifyPlots } from "../src/domain/plot-audit.ts"
import { processes } from "../src/domain/catalog.ts"
import {
  canPick,
  harvestOrchard,
  newOrchard,
  orchardFactor,
  orchardRules,
  progressOrchard,
  type Orchard,
} from "../src/domain/orchard.ts"

function idle(o: Orchard, ticks: number): void {
  for (let t = 0; t < ticks; t++) progressOrchard(o, false, false)
}

await test("An orchard matures gradually and one dry harvest depresses next year's potential", () => {
  const wet = newOrchard()
  idle(wet, orchardRules.firstAgeTicks - 1)
  assert(!canPick(wet))
  idle(wet, 1)
  assert.equal(orchardFactor(wet), 0.25)
  idle(wet, orchardRules.fullAgeTicks - orchardRules.firstAgeTicks)
  assert.equal(orchardFactor(wet), 1)

  const duration = processes.picking.ticks
  for (let t = 0; t < duration; t++) progressOrchard(wet, true, false)
  const dry = structuredClone(wet)
  harvestOrchard(wet, 1)
  harvestOrchard(dry, 0)
  for (const stand of [wet, dry]) {
    idle(stand, orchardRules.yearTicks - duration - 1)
    assert(!canPick(stand))
    idle(stand, 1)
    assert(canPick(stand))
  }
  assert(orchardFactor(dry) < orchardFactor(wet))
  idle(dry, orchardRules.yearTicks)
  assert.equal(orchardFactor(dry), 1)
})

await test("An orchard harvest matches its slot, preserves prior history and cannot skip recovery", () => {
  const opening = materialize(readWorld("worlds/rotation.yaml"))
  const picking = { type: "start", site: "terrace", recipe: "picking", slot: 1 } as const
  let before = Effect.runSync(advance(opening, [{ tick: 0, seat: 0, actions: [picking] }]))
  while (before.tick < processes.picking.ticks - 1) before = Effect.runSync(advance(before, []))
  const picked = Effect.runSync(advance(before, []))
  assert(verifyPlots(before, picked))
  const changed = structuredClone(picked)
  const output = changed.events.find((e) => e.kind === "output")
  assert(output)
  output.slot = 0
  assert(!verifyPlots(before, changed))

  const recovering = Effect.runSync(advance(picked, []))
  const stand = recovering.plots.find((p) => p.asset === "orchard" && p.slot === 1)
  assert(stand?.orchard)
  assert(verifyPlots(picked, recovering))
  const { recoveryTicks, reservesBps } = stand.orchard
  stand.orchard.recoveryTicks = 0
  assert(!verifyPlots(picked, recovering))
  stand.orchard.recoveryTicks = recoveryTicks
  stand.orchard.reservesBps = 10000
  assert(!verifyPlots(picked, recovering))
  stand.orchard.reservesBps = reservesBps
  const row = stand.history[0]
  assert(row)
  row.quantity++
  assert(!verifyPlots(picked, recovering))
})
