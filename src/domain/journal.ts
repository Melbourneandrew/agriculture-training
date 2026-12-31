import type { Plan } from "./catalog.ts"
import type { World } from "./world.ts"

// Projection of a committed resume() frame. Its plans are in dispatch order.
// Keep non-command events separate. An order acknowledgment is not a settlement.
export function actionFrame(committed: World, plans: readonly Plan[]) {
  const actions = plans.flatMap(({ tick, seat, actions }) =>
    actions.map((action, index) => ({
      tick,
      seat,
      index,
      action,
      receipt: committed.events.find((event) => event.seat === seat && event.index === index),
    })),
  )
  return {
    committedTick: committed.tick,
    submittedSeats: plans.map((p) => p.seat),
    actions,
    events: committed.events.filter((event) => event.index === undefined),
  }
}
