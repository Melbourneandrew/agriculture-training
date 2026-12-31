import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { rulesVersion, type Action } from "../src/domain/catalog.ts"
import { advance, materialize, type World } from "../src/engine.ts"
import { validFleet } from "../src/domain/fleet-audit.ts"
import { decodeManifest } from "../src/domain/setup.ts"
import { at, firm, quantity } from "../src/domain/world.ts"

function step(w: World, ...actions: Action[]) {
  return Effect.runSync(advance(w, [{ tick: w.tick, seat: 0, actions }]))
}

await test("A constrained round trip needs a real vehicle, conserved fuel and a separate empty return", () => {
  const road = { distanceKm: 101, transitTicks: 2, capacity: 10, baseCents: 10, unitCents: 1 }
  const start = materialize(
    Effect.runSync(
      decodeManifest({
        version: 1,
        seed: 73,
        ruleset: rulesVersion,
        setup: {
          water: { initial: 0, capacity: 0 },
          climate: { roadDelayBps: 0 },
          sites: [{ id: "a" }, { id: "b", fuelCentsPerLitre: 50, repairCentsPerBps: 1 }],
          routes: [
            { ...road, from: "a", to: "b" },
            { ...road, from: "b", to: "a" },
          ],
          firms: [
            {
              cashCents: 50_000,
              depots: [
                {
                  site: "a",
                  assets: [{ asset: "truck", count: 1 }],
                  trucks: [{ fuelLitres: 31, conditionBps: 20, payloadGrams: 2000 }],
                  stock: [{ good: "grain", quantity: 6 }],
                },
              ],
            },
          ],
        },
      }),
    ),
  )
  const ship = {
    type: "ship",
    site: "a",
    good: "grain",
    quantity: 2,
    carrier: 0,
    maxFee: 0,
    truck: 1,
  } as const
  const outbound = step(start, { ...ship, quantity: 3 }, ship, ship)
  assert.equal(outbound.events.filter((e) => e.kind === "rejected").length, 2)
  assert.equal(at(firm(outbound, 0), "a").assets.truck, 0)
  assert(outbound.trucks[0])
  assert.equal(outbound.trucks[0].site, null)
  assert.equal(outbound.trucks[0].odometerKm, 50)
  assert.equal(outbound.trucks[0].fuelLitres, 16)
  // The fuel balance can reconcile while leaving the vehicle unable to arrive.
  const stranded = structuredClone(outbound)
  const drive = stranded.events.find((e) => e.kind === "drive")
  assert(stranded.trucks[0] && drive)
  stranded.trucks[0].fuelLitres--
  drive.litres = Number(drive.litres) + 1
  assert(!validFleet(stranded, start))
  const arrived = step(outbound)
  assert(arrived.trucks[0])
  assert.equal(arrived.trucks[0].conditionBps, 0)
  assert.equal(arrived.trucks[0].fuelLitres, 0)
  assert.equal(arrived.trucks[0].site, "b")
  assert.equal(quantity(at(firm(arrived, 0), "b"), "grain"), 2)

  const back = { type: "reposition", truck: 1, site: "b", to: "a" } as const
  const returning = step(
    arrived,
    back,
    { type: "repair", truck: 1, site: "b" },
    back,
    { type: "refuel", truck: 1, site: "b", litres: 21 },
    back,
  )
  assert.equal(returning.events.filter((e) => e.kind === "rejected").length, 2)
  assert.equal(returning.shipments.length, 0)
  const home = step(returning)
  assert(home.trucks[0])
  assert.equal(home.trucks[0].site, "a")
  assert.equal(home.trucks[0].odometerKm, 202)
  assert.equal(home.trucks[0].fuelLitres, 0)
  assert.equal(home.trucks[0].conditionBps, 9980)
  assert.equal(firm(home, 0).cash, 50_000 - 12 - 10_000 - 21 * 50 - 10)
  home.trucks[0].fuelLitres++
  assert(!validFleet(home, returning))
})
