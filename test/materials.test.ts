import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { initialize, advance, observe } from "../src/engine.ts"
import { verifyMaterials } from "../src/domain/materials.ts"
import { at, firm, remove } from "../src/domain/world.ts"

await test("Conversion reconciles work in progress, residue, location and title even when total mass is unchanged", () => {
  const opening = initialize(47, 2)
  const running = Effect.runSync(
    advance(opening, [
      {
        tick: 0,
        seat: 0,
        actions: [
          { type: "build", asset: "mill", site: "valley" },
          { type: "start", recipe: "milling", site: "valley" },
        ],
      },
    ]),
  )
  const finished = Effect.runSync(advance(running, []))
  const e = finished.events.find((x) => x.kind === "conversion")
  assert(e)
  assert.deepEqual(
    [e.inputGrams, e.boundaryGrams, e.outputGrams, e.residueGrams],
    [10000, 0, 8000, 2000],
  )
  assert(!observe(finished, 1).events.some((x) => x.kind === "conversion"))
  assert(verifyMaterials(running, finished))
  e.residueGrams = 0
  assert(!verifyMaterials(running, finished))
  e.residueGrams = 2000
  const moved = structuredClone(finished)
  const owner = firm(moved, 0)
  at(owner, "city").stock.push(...remove(at(owner, "valley"), "flour", 1))
  assert(!verifyMaterials(running, moved))
  const diverted = remove(at(firm(finished, 0), "valley"), "flour", 1)
  at(firm(finished, 1), "valley").stock.push(...diverted)
  assert(!verifyMaterials(running, finished))
})
