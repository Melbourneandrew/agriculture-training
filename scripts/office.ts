import assert from "node:assert/strict"
import { Effect } from "effect"
import { advance, materialize, observe, officeScreen, type Action } from "../src/engine.ts"
import { readWorld } from "./definition.ts"
import { forms, plant } from "./office-plan.ts"

const spec = readWorld("worlds/claim.yaml")
for (const route of ["logger", "inspection", "missed"] as const) {
  let w = materialize(spec)
  const filings = forms(route)
  while (w.tick < 463) {
    const tick = w.tick
    const form = filings.get(tick)
    const actions: Action[] = tick === 8 ? [plant] : []
    if (form) {
      const screen = officeScreen(w, 0, form.page, false)
      assert(screen)
      actions.push({ type: "office", revision: screen.revision, signed: true, form })
    }
    w = Effect.runSync(advance(w, actions.length ? [{ seat: 0, tick, actions }] : []))
    const view = observe(w, 0)
    const events = w.events.filter((e) =>
      ["rejected", "hail", "output", "officeFee", "indemnity", "settlement", "officeDocument"].includes(
        e.kind,
      ),
    )
    if (events.length) console.log(JSON.stringify({ route, tick: w.tick, cash: view.firm.cash, events }))
  }
}
