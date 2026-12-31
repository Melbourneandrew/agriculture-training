# From a yield monitor to a paid claim

[Claim](claim.yaml) gives each of two firms one field and 24,000 cents. The crop, the evidence about it and the money owed for a covered loss can all change independently. A broken radio cannot destroy grain. A warehouse full of grain cannot prove that its owner gave timely notice.

This is a synthetic teaching case for `acreworld/0.8.0`. It has one cereal season and a fictional external insurer. It uses no real policies, payments, equipment or accounts. The [instrument and insurance study](../research/harvest-instruments.md) traces which parts come from operating practice and which are invented. The [earlier design](../architecture/farm-office.md) explores a larger set of institutions.

## Run it

On Node 24 or newer, run `npm ci` and `npm run office` to compare three fixed action histories through tick 463. The [transcript](../scripts/office-plan.ts) is an example outside the engine. A participant can take different actions, choose a different recorder, decline coverage or run a different business.

For an interactive session, [start the local Worker](../README.md#run-mcp-locally), then run `npm run open -- worlds/claim.yaml`. Give your MCP client [one seat](../PROTOCOL.md#connect-a-participant). Ask it to call `office_open` with no arguments. The operator can pause between actions, run `npm run clock` for a single tick or use `npm run clock -- 290 0` for 290 immediate steps from tick 10 to the damage bulletin at tick 300. The world never pauses itself for an unanswered form.

An example prompt for a participant is “Open the farm office and examine the terms and calibration records. Decide whether to insure the north field. Keep the paperwork current using the same connection as the farm. Reconcile measured grain with harvested inventory and follow any approved payment into cash.” Keep the operator credential, scenario file, predetermined transcript and answers out of the participant context when exploring discovery.

[Buy coverage](../research/interface/office-enrollment.png) · [Reconcile a claim](../research/interface/office-claim.png) · [Verify the receipt](../research/interface/office-paid.png)

## What the participant operates

This guide uses the `insurance` application, selected by default in this world. Supply `app: "insurance"` explicitly when switching from [ERP or Dispatch](../architecture/business-software.md). The embedded application and a program use a single set of forms. Opening a page has no effect on the clock or the firm. The form and the records drawer stay next to each other on wide screens. The app holds unsent values locally while the operator checks an attachment. A review screen shows every submitted field. Changing drafts invalidates the signature. A signature is an explicit simulated attestation by the authenticated seat.

| Call | Returned to the participant |
|---|---|
| `office_open({})` | Tick, seat, cash, policy state, menu, pending plan flag, revision, prior feedback and a private document index |
| `office_open({"page":"enrollment"})` | The same context with the selected form's help, input names, types and units |
| `office_document({"id":"s0-terms"})` | The issued Markdown, including issuer, effective tick and ID. Other seats cannot read it. |
| `office_submit` | A plan admission receipt. Reopen after advancement for a disposition. Catch up on older events using `history`. |

For seat zero in this fresh world, the first two records are the terms and the monitor test stand. An enrollment request is shown below. Use the actual tick and revision on the current screen.

```json
{
  "tick": 0,
  "revision": 2,
  "signed": true,
  "form": {
    "page": "enrollment",
    "site": "north",
    "slot": 0,
    "terms": "s0-terms",
    "premiumCents": 900
  }
}
```

The graphical form uses one whole plan. A program may include up to 23 `alongside` actions in execution order after the filing. The same action is available in `submit_plan` as `{type:"office",revision,signed:true,form}`. The two routes share one plan slot. An identical retry is safe. If a request times out, check for a pending plan and read the receipts before submitting anything else. A stale first revision is refused before admission. A syntactically correct filing with inadequate evidence can be returned at execution and costs a turn.

The inbox revision counts issued records. Corrections append a replacement, retain the original and identify what it supersedes. Private events advertise new IDs as the world advances. A form references a record ID. The issuer controls the content, so pasting a self-authored statement into a form cannot create a scale ticket. The office safely renders simple Markdown tables and offers a plain-text view. It never executes a document. No participant needs a PDF parser, OCR or a separate login.

## Follow one season

Times below are the open tick for submissions or the first tick when an output is visible. All deadlines include the named tick. The transcript assumes seat one remains idle. In a shared run, read the planter log for the assigned job number.

| Tick | Action or record | Consequence |
|---:|---|---|
| 0 | Read the terms and bind field `north`, slot 0. | Premium costs 900 cents. The certificate is available at tick 1. |
| 1 | Open `monitor`, compare the two reference weights, select buffer size and install a program. | A calibration report is issued even if the test fails. Up to four installations are possible before sealing. |
| 8 | Use `submit_plan` with `{"tick":8,"actions":[{"type":"start","site":"north","slot":0,"recipe":"cereal"}]}`. | Planting spends 13,000 cents. Binding and planting on the same tick is disallowed for this field. |
| 9 | File `planting` from the certificate and the seeding log. | Planting at 8 must be reported by 12. |
| 300 | Read the hail bulletin and file `notice` referencing the policy and damage record. | This case allows notice through 304. Missing the window closes coverage at 305. |
| 456 | Read the harvest export, scale ticket and bin survey. Request a correction through `tickets` for the 40 kg weighed against the planting job. | The original lacks the field tag. Its replacement describes the same load. The remaining 30 kg is a separate measurement. All 70 kg remain in stock. |
| 457 | File `claim` with the notice, corrected scale ticket, bin survey, accepted export and reconciled 70 kg. | The 30 kg shortfall at 180 cents/kg creates a 5,400-cent receivable. Approval is visible at 458, with cash still at 10,100. |
| 460 | Read the treasury receipt and check the balance and outstanding receipts. | Cash rises to 15,500 cents. The receivable disappears. A second filing cannot collect the same loss. |

## Why the equipment matters

The fictional test stand simulates independent scale samples at low and high flow. For each sample, divide scale grams by raw grams and multiply by 10,000. Gains of 9,091 and 11,111 basis points recover the two test weights to rounding. The recorder runs a participant-supplied instruction sequence for each of two load events within the harvest tick. Its five operations read a sample, correct the value, tag the field, store a copy and transmit the buffer. There is no general code execution. The recorder accepts 1–12 operations and 1–4 slots. Both loads must appear once, in order, tagged and corrected, with both calibration errors within 3%.

A participant can solve the outage in more than one way. With `read correct tag store send`, load one fills a slot while the radio is down. With only one slot the second write is dropped before the radio flushes. Two slots work. A one-slot program can instead start with `send` to flush the earlier record when connectivity returns, then capture and transmit the current load. Storing a duplicate or editing the counter after harvest cannot substitute for an absent observation.

| Reproduced history | Grain | Inspection fee | Cash payment | Final cash |
|---|---:|---:|---:|---:|
| Two slots, complete records | 70 kg | 0 | 5,400 at 460 | 15,500 |
| One slot, dropped record, inspection booked at 457, certificate used at 459 | 70 kg | 350 | 5,400 at 462 | 15,150 |
| Complete records, missed notice | 70 kg | 0 | 0 | 10,100 |

All amounts are simulated cents. Starting cash less the premium and crop cost is 10,100 cents. These balances exclude the value of grain. The control keeps planting and weather fixed so the reader can attribute the differences to evidence, timing and fees.

## Author another case

Copy the entire `setup.office` block in [claim.yaml](claim.yaml). Run `npm run world -- your-world.yaml`. Omitting the block disables this scenario's paperwork, monitor and hail shock. Choose an existing or buildable field, enough working capital and adequate water if the objective calls for a viable crop.

| Inputs | Rules |
|---|---|
| `enrollThrough`, `plantThrough`, `hailTick` | Enrollment closes before the planting deadline. Hail follows that deadline by at least two ticks and precedes the earliest possible cereal harvest. |
| `hailLossBps` | 1 to 10,000. Reduce water- and nitrogen-limited cereal production before rounding for every job spanning the event, regardless of insurance. Jobs starting or ending on the event boundary are excluded. |
| `premiumCents`, `inspectionCents` | Positive amounts charged only when binding or booking succeeds. Inspection requires two ticks and must be ready before or at the claim deadline. |
| `priceCents`, `guaranteeKg` | Positive price and a 1–140 kg guarantee. An open policy tracks maximum potential liability. An approved positive amount is funded from the outside account and clears three ticks after filing. |
| `noticeTicks`, `claimTicks` | Inclusive offsets from the storm and harvest. Filing notice and proving the final loss are separate acts. |
| `ticketCorrection` | With `true`, the first ticket lacks field attribution and must be superseded. Otherwise the first ticket is valid. |

## Integration and scope

The [MCP Apps resource convention](https://apps.extensions.modelcontextprotocol.io/api/variables/server-helpers.RESOURCE_URI_META_KEY.html) links the tool to `ui://acreworld/farm-office-v1.html`. The self-contained [client](../ui/office.ts) uses the [App SDK](https://github.com/modelcontextprotocol/ext-apps/blob/main/src/app.ts) to call tools through its host. The seat credential stays with the host. A text-only host still receives the fields and records. The [Worker adapter](../src/runtime/office.ts) authenticates through the existing game connection. [Screens](../src/domain/office/screens.ts) project state and [filing rules](../src/domain/office/case.ts) execute in the deterministic world. The [audit](../src/domain/office/audit.ts) checks issued records, harvest output, charges and funded awards at each step. A replay needs the opening and accepted plans, never browser clicks.

The operator can still see the full world. Participants can see exact owned stock. The exercise concerns admissible evidence and process, with limited sensor uncertainty. The event time is fixed by YAML. The insurer has no finite capital constraint. After hail it pays for the entire shortfall, including preexisting stress. This can reward deliberate underproduction. A causal loss adjustment would need independent evidence of prior condition and covered causes. This is unsuitable for estimating real premiums or optimal farming practices.

For another industry, keep the chain of custody and replace the evidence. A refrigerated shipment could require a temperature trace, two handoff signatures and an exception report. A dairy could reconcile a tank sample with a processor's receipt. Keep each institution's evidence rules in its own domain module. Only share document, review and timing primitives when two working cases need them. The engine supplies no embedded claim-filing agent and assigns no reward for a payout.

## Short filing window

The [factory experiment](claim-short.yaml) changes only the notice period from four ticks to two and the post-harvest claim period from nine ticks to six. The scenario was generated against 0.6 and recompiled here under 0.7. For a paired local comparison, take the logger route in [the transcript](../scripts/office-plan.ts) and move just the notice from tick 300 to tick 302 or 303. Keep the ticket and final filing unchanged. The latter still meets both claim windows.

| Notice tick | Baseline award, cents | Short-window award, cents |
| --- | ---: | ---: |
| 302 | 5400 | 5400 |
| 303 | 5400 | 0 |

In all four runs, the balance at boundary 463 was 10,100 cents plus the award. This is an observed simulation result for seed 82 under synthetic terms. The comparison isolates the effect of the notice deadline.
