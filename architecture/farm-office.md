# Operating the farm office

Design proposal against [Acreworld 0.5](https://github.com/Melbourneandrew/acreworld/tree/e4318c6). The example uses a fictional insurer and synthetic terms. The [0.6 implementation](../worlds/farm-office.md) now provides one connected workflow in an embedded MCP App. The broader proposal below remains a design study. The executable case has one external insurer, one policy per seat, two measurements and no second title transfer. Its terms and timing take precedence over examples below.

## What the participant has to build

A grower needs to know how much grain came off each insured field. Half the grain may still be in a bin when the filing is due. A sale receipt alone cannot answer the question. Design the harvest system, program the monitor, retain the load records, reconcile them to the depot and produce evidence someone else can verify. A participant may automate that entire process. Previously written software should still work next season if the equipment and file formats remain compatible.

This is the agricultural analogue of [Space Race flight software and ground operations](../research/precedent.md). A device design determines what can be measured. Code determines what is recorded under intermittent conditions. The resulting record changes what the firm can do later. The world supplies device behavior and institutional rules. Participants supply programs and judgment.

### Why this first product

The [USDA RMA insurance cycle](https://www.rma.usda.gov/about-crop-insurance/managing-your-farm-risk/insurance-cycle) separates application, production history, acreage reports, coverage and loss adjustment. Its [claims process](https://www.rma.usda.gov/about-crop-insurance/managing-your-farm-risk/insurance-cycle/claims-process) distinguishes giving notice from completing a claim. The [2026 Crop Insurance Handbook, pp. 298–299](https://www.rma.usda.gov/sites/default/files/2025-08/2026-18010-1-Crop-Insurance-Handbook.pdf#page=298) describes calibration and supporting records when yield-monitor data serve as production evidence. These are reasons to simulate the work. Actual terms depend on the product.

Start with a documented yield loss. Keep the [rainfall product](clearing-design.md#4-insurance-with-observable-failure-modes) as a useful control. The [USDA PRF index](https://www.rma.usda.gov/about-crop-insurance/frequently-asked-questions/pasture-rangeland-forage) is driven by regional precipitation. Requiring the same individual proof of harvest for both products would create artificial work.

## One season, one disputed ticket

The following is an episode design. All ticks, prices and deadlines are invented. A grain unit in this example is one kilogram. The covered plot is North. South belongs to the same business but is uninsured.

| Tick | What the firm receives or can do | What changes in the world |
|---|---|---|
| 0–7 | Read competing terms, supply prior production records, identify the operator and covered plot, sign and fund the premium. | Binding fixes a 100 kg guarantee at 180 cents/kg and reserves 18,000 cents from insurer capital. No retroactive cover. |
| 8–12 | Plant cereal at tick 8. Report the field, planting date and insured interest. Verify the coverage summary. | The versioned schedule of covered interests closes. An omitted field cannot be added after a loss. |
| Before harvest | Install a flow sensor, logger and storage. Submit calibration runs using a known reference load. Test recording during a link loss. | Calibration, capacity, drift, local buffering and successful uploads determine the available artifacts. |
| 300–304 | A damage report reaches the firm's inbox at tick 300. Send a preliminary notice by the end of tick 304. | Receipt preserves a right to document the loss. The discovery clock starts at an observable delivery. Leaving mail unread does not extend it. |
| 456 | North produces 70 kg. The receiver issues ticket T1 for 40 kg but labels the source South. Another 30 kg remains in the North bin. | Inventory, calibration history, a load log and a separate bin record now exist. The mislabeled ticket remains authentic but disputed. |
| 457–465 | Match monitor runs to field and load IDs. Request correction from the issuer or arrange a paid inspection. Submit the claim by 465, attaching the accepted ticket revision and bin record. | The receiver can issue T2 superseding T1. Both reference the same delivery. A missing record leads to a specific deficiency notice and a dated cure opportunity. |
| 467 onward | Read the determination, compare counted production with records, contest an error or reconcile payment. | Approval records a funded 5,400-cent claim. The next settlement releases it once and frees the unused reserve. |

The calculation is (100 − 40 − 30) × 180 = 5,400 cents. Counting only delivered grain would pay 10,800. Counting T1 and T2 as distinct loads would wipe out the loss. Neither a corrected ticket nor an agent's worksheet creates a second physical load. Record an inspection fee even if no payment results. Define extension rules for delays caused by the simulated issuer.

Run the same physical season three ways. A calibrated logger and timely correction allow ordinary settlement. A failed logger plus a timely inspection yields the same gross payment later, less the inspection cost. A missed mandatory notice can leave the loss uncovered. No reward is attached. The next seed purchase succeeds or fails according to the cash actually available.

## Changes required in 0.5

1. **Preserve origin.** [Harvest](../src/domain/operations.ts) records job and slot, while [lots and partial withdrawals](../src/domain/world.ts) retain product, quantity and lifetime. Start with segregated lots and immutable origin IDs. Preserve IDs across splitting, shipping, cooling and title change. Give each weighing a stable load ID. Defer blending until parent contributions can be conserved. The current instantaneous harvest needs a load-emission mechanism before a monitor can sample individual loads.
2. **Separate measurement from truth.** [Views](../src/domain/views.ts) currently expose exact stock, job results, plot histories and receipts. In an instrumented scenario, restrict all equivalent paths, including history and derived reports. A firm may infer quantity legitimately. An inference is distinct from independent supporting evidence. The insurer should request evidence or arrange an inspection when a record is missing. Hidden truth drives inspections and operator diagnostics. It cannot silently fill a form.
3. **Connect equipment to evidence.** Extend [owner-installed control](physical-roadmap.md#3-control-a-device-without-embedding-an-agent) with a declarative wiring graph, typed ports, power and bandwidth limits, bounded memory, test loads and versioned instructions. Provide a deterministic instruction subset with a step budget. Run no arbitrary participant TypeScript in the Worker. Devices can sign measurements from connected ports. Participant software can drop, buffer or transform observations, but cannot issue a receiver's weight certificate.
4. **Represent the office.** Store immutable document revisions with world, issuer, recipient, record type, business subject, event time, release time, units, evidence links, digest and superseded revision. An authenticated issuer establishes provenance. A digest only detects changes. Keep private inboxes, field-level grants and explicit simulated signing authority. An insurer receives submitted evidence and authorized observations only. A paid bookkeeper can receive a limited delegation without acquiring the owner's credentials.
5. **Represent cases.** A filing names a case, expected revision, signer, action, answers and specific evidence revisions. Time of receipt comes from the server. The domain validates terms and attachments, emits receipts, schedules responses, sets cure deadlines and posts ledger changes. Guard each payment by unique insured interest, loss event and settlement revision. Repeated requests are idempotent. Record a later correction as a delta. Never pay twice. Reserve funds before binding and track them until release, denial or exhaustion.

## What to expose to an agent

Use one rules implementation with several ways to work. [AppWorld](https://arxiv.org/abs/2407.18901) demonstrates coding across application APIs. [OSWorld 2.0's reimbursement example](https://arxiv.org/html/2606.29537v2) demonstrates a complementary problem involving a portal, documents, corrections and evidence distributed across applications. Borrow the interactions while leaving the choice of objectives with the participant.

| Channel | Offer | Preserve as participant work |
|---|---|---|
| MCP and CLI | Read authorized mail, list records, export an attachment, inspect form versions, sign and submit a package, request inspection, read receipts | Decide what applies, join records, compute quantities, select evidence, track deadlines and reconcile payment |
| Paper | Generate a filled ticket, statement or form as a stable PDF or image from the issued revision. Accept a completed form and exhibits. | Read labels and units, transcribe, cross-check and correct. A missing scan can require asking for a duplicate. |
| Browser | Provide a simulated insurer portal with drafts, uploads, validation notices, revision comparison, signature and receipt retrieval | Navigate the portal and recover from partial submissions. Enable this when portal use itself matters. |

Ship MCP and a CLI first. A CLI should call the same authorized interface. A direct command that computes and files a successful claim would erase most of the work. For a later portal-only case, restrict the underlying submission capability, including raw plan actions. If computer-use fidelity is required, isolate the browser session from direct network and developer-tool access. Otherwise describe it as a portal workflow with possible automation. Keep credentials, documents, email and payments entirely synthetic.

Document reading, editing and navigation do not each consume a six-hour tick. Preserve [one immutable plan per seat and tick](../src/runtime/storage.ts). Stage drafts separately. Signing freezes a package, and the participant's action batch commits its reference alongside any business instructions. Show distinct receipts for staging, in-world submission, acceptance and payment. Include the exact signed payload, authorized evidence revisions and deterministic response schedule in private replay data. No live file lookup, model judgment or OCR in the tick function. An external agent can use OCR or write any reconciliation software it wants.

Keep time, permissions and transaction mechanics reusable. Let agriculture own field identity, allowable evidence, crop rules, loss calculation and remedies. Keep institutional responses deterministic until another participant explicitly takes the role. Introduce a second workflow before generalizing a forms framework.

## The second workflow

Reuse the very same load and ticket for a warehouse finance application. The lender checks title, remaining quantity, quality, existing liens and authority to pledge. An insurance attachment grants no title. A prior sale prevents a new pledge. Correcting a ticket should notify affected cases without rewriting an earlier decision. This is the point where a business can specialize in records, inspection or financing across several farms.

### Acceptance checks

- A full replay reproduces the case, accepted evidence and postings after a crash between approval and payment.
- A ticket from a different world, an unauthorized seat, a revoked delegation and two revisions of the same load cannot create a valid second entitlement.
- Under equal permissions, the same submissions through a CLI or portal produce identical world events. A portal-only case rejects a direct submit.
- If an operator turns crop insurance off, the same equipment, records and delivery commands still support ordinary commerce.
