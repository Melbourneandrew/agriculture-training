# Cold chain incident library

Each file opens independently. The operator knows the weather schedule. For a blind run, give participants their own MCP credentials and keep the manifest and replay private. These are synthetic stress cases. See the [coverage assumptions](../../research/disruption-decisions.md) and [software precedents](../../research/business-software.md).

From the repository root, run the headless study without credentials.

```sh
npm run world -- worlds/incidents/*.yaml
node scripts/incident-study.ts
```

The [study](../../scripts/incident-study.ts) advances each world for 16 ticks without intervention, checks access to claim records in two-seat worlds and compares the final state against a restart from tick 5. It then runs three signed-form strategies against the same dairy, checking cash, units and settlement independently. All strategies live outside the simulation.

## Valley Dairy across five applications

With [local MCP](../../README.md#run-mcp-locally), run `npm run open -- worlds/incidents/valley-dairy.yaml`. Use seat 0 for the calls below. At each tick use `office_open` with the app and page, read reports via `office_document`, then `office_submit` with the same app, tick, revision, `signed: true` and the form including its page. Have the operator advance once with `npm run clock -- 1` after each submission or idle tick.

| Tick | App / page             | Decision                                                                                                       |
| ---- | ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| 0    | monitoring / subscribe | Cap the subscription at 120¢.                                                                                  |
| 1    | monitoring / arm       | Set the alert to 80 tenths of a degree Celsius.                                                                |
| 2    | dispatch / shipment    | Ship four milk units from dairy to port using carrier 0 and zero carrier fee. Own operating cost is 120¢.      |
| 3    | erp / sale             | Offer all four at a limit of 253¢ each. Check the fill and subsequent receipt.                                 |
| 4    | response / backup      | After the first outage reading, rent 12 cooling slots for at most 450¢ total.                                  |
| 5    | claims / file          | Read the case. Copy the loss ID, evidence ID and exact lost units. Check the outstanding receipt after filing. |
| 6–9  | Observe                | Advance through settlement. Compare money received and stock remaining separately.                             |

For manual inspection skip ticks 0 and 1, use claims / inspect at tick 5 with a 270¢ cap, then file at tick 6. For the no-backup run skip only tick 4. Results at tick 10 in cents and units follow.

| Run                    | Milk left | Covered loss | Award | Paid at tick |  Cash |
| ---------------------- | --------: | -----------: | ----: | -----------: | ----: |
| Armed monitor + backup |        12 |            8 |  1660 |            8 | 11592 |
| Inspection + backup    |        12 |            8 |  1660 |            9 | 11442 |
| Armed monitor only     |         0 |           20 |  4300 |            8 | 14682 |

The first row starts with 10000¢, adds 1012¢ in sales and 1660¢ in claims, then subtracts 120¢ each for freight and monitoring, 450¢ for rental and six 65¢ chiller charges. Dropping backup leaves 3090¢ more cash but sacrifices 12 milk units. Recovering that difference requires 257.5¢ net per saved unit before any future carrying costs.

Cooling slots go to the earliest expiry **each tick**. Uncooled lots age faster and can move ahead in the queue. Try lowering responseBps to 5000 and raising rejectDeciCHours to 1100. A delayed rejection can still destroy stock after cooling resumes. Only the first qualifying loss during interruption opens a case. A late physical loss may have no award.

## Choose another constraint

| World                                   | Experiment                                                                                               |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [Quiet grid](quiet-grid.yaml)           | Replay dairy decisions without an outage and measure unused fees.                                        |
| [Trip switch](trip-switch.yaml)         | Follow residual heat after a short interruption.                                                         |
| [Flash loss](flash-loss.yaml)           | Rent before the first alert or react afterward.                                                          |
| [Rolling grid](rolling-grid.yaml)       | Repeat one decision rule across seeds with stochastic outages.                                           |
| [Two strikes](two-strikes.yaml)         | Reserve refrigerated capacity for the second interruption after the first case consumes cover.           |
| [Expired plan](expired-plan.yaml)       | Shift subscription timing across the loss frame.                                                         |
| [Short notice](short-notice.yaml)       | Try inspection then filing on the deadline. Repeat one tick later.                                       |
| [Bridge loan](bridge-loan.yaml)         | Price a draw against a funded receipt that arrives after the rental decision.                            |
| [Long settlement](long-settlement.yaml) | Extend beyond tick 30 and separate awarded funds from spendable cash.                                    |
| [Shared chiller](shared-chiller.yaml)   | Move fish or milk first and inspect which lots get the slots.                                            |
| [Salad coop](salad-coop.yaml)           | Split shipments to match thin local demand.                                                              |
| [Orchard press](orchard-press.yaml)     | Compare pressing fruit with waiting for road access.                                                     |
| [Night shift](night-shift.yaml)         | Time a barn work order. Trace fresh output separately from stock held at outage onset.                   |
| [Island fish](island-fish.yaml)         | Seat 0 hires seat 1. Compare freight income, cargo title and who can read the case.                      |
| [Private tender](private-tender.yaml)   | Match a buyer and seller without a public bid. Verify that a buyer cannot open the seller's claims desk. |
