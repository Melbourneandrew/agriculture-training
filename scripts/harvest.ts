import { Effect } from "effect"
import { advance, materialize, observe } from "../src/engine.ts"
import { readWorld } from "./definition.ts"
import { plans } from "./harvest-plan.ts"
import { nev } from "./nev.ts"

const manifest = readWorld("worlds/harvest.yaml")
for (const variant of ["both", "no-sale", "no-hedge"]) {
  let w = materialize(manifest)
  for (let tick = 0; tick <= 8; tick++) {
    const view = observe(w, 0)
    const { freeCashCents, restrictedCents, fundedProceedsCents } = nev(view)
    const grain = view.bidsAndAsks.filter((q) => q.good === "grain")
    console.log(
      JSON.stringify({
        variant,
        tick,
        grainIndex: view.indices.find((i) => i.good === "grain")?.cents,
        bids: Object.fromEntries(grain.map((q) => [q.site, q.bid])),
        freeCashCents,
        restrictedCents,
        fundedProceedsCents,
        units: view.futures[0]?.units ?? 0,
      }),
    )
    if (tick < 8)
      w = Effect.runSync(advance(w, plans(tick, variant !== "no-hedge", variant !== "no-sale")))
  }
}
