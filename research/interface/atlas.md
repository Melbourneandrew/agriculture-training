---
type: study
title: "What the operator can see and prove"
status: draft
generated: {by: "process:codex"}
---
# What the operator can see and prove

Interface atlas · 15 December 2026 · Desktop study

The most useful design decision in Space Race is the distinction between an asset, what can be seen about it now, and what can be demonstrated later. A machine can be working while no fresh trace is available. A command can be accepted while the requested operation still has to happen. A capable agricultural console should make those distinctions equally obvious to a person and an agent.

## How to read this record

- **Observed in the supplied image.** The private company overview at the [Space Race console](https://space-race.durableintel.com/#/console). The browser annotation describes a 1,075 × 955 viewport. The supplied raster is approximately 1,280 × 1,137. Measurements below use the raster grid where specified. They are estimates from the image, never CSS values.
- **Observed in the browser.** The inspection at 1,280 × 720 yielded a second layout and additional visible controls. The [inspection notes](console.md) give the details. No saved commercial data, credentials or application source are needed to understand these structures.
- **Documented behavior.** The event site archive and the 18.4.0 engineering reference, both captured on 12 December, explain simulation semantics. The links below point to their original publications. A documented mechanism does not prove a specific button uses it. The archived event pages omit interactive behavior.
- **Proposed for Acreworld.** The farm workspace is an original design exercise. It illustrates one possible visual client for the main MCP. The labels, specimen records, account names and button placement in the mockup do not define the API.

## Plate 1 · Anatomy of the company console

![Seven annotated regions of the full company view](console-structure.svg)

[View full size](console-structure.svg)

### Layout notebook

| Region | Approximate raster bounds in the supplied image | Information design |
|---|---|---|
| Global navigation | x303–977, y17–66 | A centered capsule holds the product mark, Overview, Live, Console, Admin and the simulation clock. The selected global mode and elapsed time remain distinct. Admin was visible as a label only. |
| Company panel | x19–1261, y81–1118 | Almost the whole view, with a narrow perimeter revealing the scene. A subtle outline and translucent background separate it from the world. |
| Identity and view | x41–1238, y101–246 | Firm and live status first. Site and local time below. Connection controls are grouped separately. Map-like and split-view controls sit at the far right. The apparent purpose of an icon is weaker evidence than a labeled control. |
| Summary | y247–327 | Four adjacent groups use label, emphasized value and a second line. Net wealth is paired with cash, asset count with location, link count with signal tier, and stream sequence with buffered occupancy. |
| Local navigation | x41–1238, y330–373 | Seven nearly equal targets. Overview here describes the selected firm. Overview in the global navigation describes another scope. A small indicator appears on Submit. Its meaning cannot be inferred from color alone. |
| Event task | y388–466 | A one-row submission summary with repository, video and edit affordances precedes operating data. No submission action was required to inspect it. |
| Left pane | x41–618, y488–1071 | A list announces total size and visible range. A separate scroll track bounds the asset feed. The list footer explains that additional entries exist and provides a full-list destination. |
| Right pane | x656–1237, y488 onward | Trace and scan regions explain the observation window, equipment and data collection prerequisites. Their empty states carry information even while other panels contain live readings. |
| Lower edge | y1071 onward | A horizontal rule and the next pair of headings signal more content. The cropped image alone does not show those panels in full. |

### Small decisions worth remembering

- **Repeated elements carry stable meaning.** A telemetry row starts with the asset and its location. The next line conveys installed software, signal and health state. The final two rows pair numeric readings with simple rings or a horizontal meter. Units stay beside numbers. The asset list can be scanned vertically without opening every row.
- **Color has several jobs.** White marks primary data, gray provides context, cyan emphasizes readings and controls, green suggests healthy connections, and amber marks elapsed time. The surrounding scene changes the background behind text. Give a new interface an opaque reading surface, a written status and a focus indicator independent of color.
- **The full screen has at least three scopes.** Global navigation, company section and selected record can each change independently. In Acreworld give each scope an accessible name and include the full path in the agent's response. Preserve list position and filters when returning from a document.
- **Bounded regions can conceal information.** There is scrolling inside the panel and inside the list. Give keyboard users a direct way to the complete list. Supply explicit counts and cursors to agent clients. Do not let a visible subset masquerade as the whole inventory.

## Plate 2 · Scene and workspace

![Desktop regions of the Live scene and the Split company console](scene-layouts.svg)

[View full size](scene-layouts.svg)

These are diagrams of visual footprints, with the background scene replaced by a registration grid. The two arrangements were observed at the same viewport size. Neither establishes a mobile breakpoint.

| Surface | Browser observation | Implication for the farm client |
|---|---|---|
| Live | A centered mode selector, camera targets at upper left, and switches for ground or survey views at upper right. A tall company list stays to the left. A narrow strip of tools stays to the right. Shortcuts and a scale sit along the bottom. | Give the regional map room for actual fields. Allow a user to examine a machine or a route while keeping the spatial relationship visible. A ranking or winning condition is unnecessary. |
| Split company view | The panel spans approximately x675–1264, y69–704. The first 257 px stay available above the scrolling surface. At 589 × 635 px, that leaves about 378 px of height for work. | Keep a compact identity, clock and unsaved state when the panel narrows. Drop redundant metrics before hiding the active field, record identifier or deadline. |
| Fleet | A search box, location selector and link filters narrow a longer card list. The overview gives a smaller preview. | Search machines by serial, field, program and last contact. A disconnected instrument is different from an instrument with an empty buffer. |
| Blueprints | A wrap of selectors precedes a model viewer with engineering labels, viewing controls and a specification row. | Let a participant inspect sensor placement, the link to the logger, power and storage constraints, and calibration results. Show which configuration was active on the harvest date. |
| Ground | Site conditions, a compass, three weather measures, owned sites, an expandable directory, a station table and queued commands appear in the same work area. | Join site access, weather, field jobs, inventory and pending commands by stable location. Distinguish operating rights from proximity. |
| Market | Inventory by depot and a summary of the next market batch are visible. | Show location, observed price and offered volume together. Follow an actual fill into a dated receivable. A quote or a pending sale cannot fund another purchase. |

### Which facts can be trusted?

| Visible cue | Reference supporting the interpretation | Suggested Acreworld behavior |
|---|---|---|
| A live company and a link tier | [Protocol, telemetry and streams](https://space-race.durableintel.com/docs/protocol) distinguishes what can be downlinked from what exists in the world. | Display capture tick and received tick separately. Never silently replace an absent observation with zero. |
| Buffer occupancy and a recent trace window | [Event simulation guide](https://mntnview-hack.durableintel.com/sim) and [stream ingestion guide](https://mntnview-hack.durableintel.com/cookbooks/stream-ingestor) describe a 16-tick server history. The private screenshot shows a 32-tick trace window and a separate buffer counter. These are three different quantities. | Distinguish a device buffer in records, a display horizon in ticks and a durable case archive. A farmer might still have a scale receipt after the monitor has overwritten its oldest sample. |
| Onboard software and qualification | [Onboard programming guide](https://space-race.durableintel.com/docs/flight-vm) and [local qualification guide](https://mntnview-hack.durableintel.com/cookbooks/local-rk4-hitl-pipeline) identify separate development, test and execution responsibilities. | Store the installed version, measurement settings and a field association. Passing a bench test cannot prove a field measurement was uploaded. |
| A delayed operation | [Protocol, action receipts](https://space-race.durableintel.com/docs/protocol) distinguishes a queued command from its execution. | Distinguish local draft, queued plan, filing receipt, decision and paid balance. Check the latest receipt before issuing another request. |
| Depot inventories and contracts | [Action and market reference](https://space-race.durableintel.com/docs/actions) describes exchange and service arrangements. [Acreworld's market guide](../../worlds/markets.md) records its own trading conventions. | Keep title, physical custody, restricted collateral and spendable cash separate. A financial hedge creates no stock and a proof of delivery creates no second load. |

## Plate 3 · The agricultural equivalent

![Original concept showing the relationship between a monitor log, alternative tickets, a bin record and an unfiled case](farm-office-concept.svg)

[View full size](farm-office-concept.svg)

This is a proposal for a later visual client. It takes the [worked case](../../architecture/farm-office.md) as its subject. Its fictional ticket examples illustrate revision handling. They are not live record identifiers or a claim about what appeared on the Space Race site.

Think of a case as one place to inspect related documents and take authorized actions. The browser can offer a split view. An agent can inspect the same set of screens and read the original Markdown documents through the game's main MCP. A browser-specific click sequence should add no extra knowledge or economic privilege.

| Agent's question | Workspace | What should survive if the client disconnects? |
|---|---|---|
| What can I do here and by when? | Desk and enrollment | Latest case revision, terms, applicable interest, premium and last permissible filing tick |
| Which readings will be usable? | Monitor and planting | Installed configuration, low and high flow evidence, field slot, job, capacity and last uploaded record |
| Did the insurer receive notice? | Notice and receipts | The precise covered event, signed submission, effective tick and disposition |
| Why does this ticket conflict with the load log? | Tickets and document viewer | Issuer, event time, document ID, corrected reference and shared physical load |
| What if the monitor missed a load? | Inspection | Fee, eligibility, request receipt, waiting period and report when available |
| What happened to the claim? | Claim and receipts | Counted production, accepted record IDs, determination, payment due and settlement |

### A meaningful task for an agent

1. Read the institution's desk through `office_open`. Identify the current case, form and deadline. Inspect the relevant records through `office_document`. Separate an issuer's statement from text supplied by a participant.
2. Compare the monitor record against the ticket. Preserve the load identity through a correction. An incorrect field tag requires an issuer response. Merely editing a copy of the Markdown cannot change the issuer's record.
3. Compare the weigh ticket with the bin evidence. In the design example, 40 kg weighed and 30 kg separately surveyed means 70 kg harvested. A replacement ticket accounts for the same 40 kg once. The participant has to reconcile these records. The illustrated screen intentionally leaves the answer out of the form.
4. Submit the required form through `office_submit` under the seat's authority. Read the resulting status before choosing the next operation. The journal and ledger determine what the world accepted. A highlighted button or a changed draft is insufficient proof of settlement.

The drawing's local draft, comparison button, sidebar and responsive behavior are design suggestions. Consult the [protocol](../../PROTOCOL.md) for the executable contract and the [physical roadmap](../../architecture/physical-roadmap.md) for instrumentation proposals. Every fictional value in the drawing belongs to the worked case.

### Checks for the graphical client

- Check the same case through two authorized clients. A second client should discover an intervening correction and identify the current revision. A different firm must be unable to infer the document contents from search results, counts, previews or history.
- Test the screen with a full device buffer, an interrupted upload, a superseded record, an unavailable inspection and a payment that has been approved but is still due. State exactly which fact is missing and which actions are available without supplying a solved claim.
- Repeat an operation after a lost response. The same submission must never generate a second fee, payment, delivery or new physical load.
- At 1,280 × 720 and 1,075 × 955, verify that source, quantity, units, active seat, case and deadline fit together. At narrower widths, move from two columns to a record list followed by a document view. Preserve the selected record across the switch. Keep the full interface operable by keyboard.
- Compare Markdown, visible labels and accessibility names with the same authorized projection. Use plain text for labels. Treat attachments as untrusted data. Do not allow a document to issue commands, load remote resources or change who can see a record.

## Implemented Farm Office · 0.6

The images below show the Acreworld client using only synthetic records from [Claim](../../worlds/claim.yaml). A sandboxed Chrome iframe loaded the bundled MCP App from a local Wrangler Worker. A test host relayed tool requests through the MCP client SDK. Six forms went through the iframe. The ordinary planting action and operator clock used their own protocol calls. A separate layout check covered five viewport widths from 320 to 1,024 pixels. Production host support can vary.

1. [Buying cover](office-enrollment.png) places the issuer's terms beside the unsigned fields.
2. [Filing a claim](office-claim.png) shows a corrected ticket ID, bin survey and the monitor's two measurements. The participant supplied the total.
3. [Checking the payment](office-paid.png) shows the receipt and bank balance at tick 460.

The same renderer now also supports [Farm ERP](office-erp.png) and [Dispatch](office-dispatch.png) with a shared switcher and table reader. See the [application guide](../../architecture/business-software.md) for the verification trace.

The [case walkthrough](../../worlds/farm-office.md) records the calls, timings and alternate outcomes. The [local Worker check](../../scripts/smoke.ts) exercises the underlying tool sequence and replay without depending on a particular desktop host.
