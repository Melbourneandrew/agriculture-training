---
type: study
title: "Space Race operator interface field notes"
status: draft
generated: {by: "process:codex"}
---
# Space Race operator interface field notes

15 December 2026 · [Diagram atlas](atlas.md) · [Game overview](https://space-race.durableintel.com/) · [Live scene](https://space-race.durableintel.com/#/live) · [Company console](https://space-race.durableintel.com/#/console)

A useful way to understand this interface is to follow a single machine through it. In the world view the machine is an object with a location. In the company view it is one of many assets with a communication link, an installed program and a status. In the history panels it might have no recent measurements at all. A participant needs to be able to move between those three views without losing track of the machine.

## Evidence and scope

I inspected the running site in a temporary in-app browser tab at 1,280 × 720 with an existing signed-in session. I also compared the supplied image of the expanded company overview. All measurements below approximate pixels in the browser viewport. The [atlas](atlas.md) separately records measurements from the supplied image.

I navigated between views, changed layout, opened directories, switched inspector tabs, applied a fleet filter and scrolled. For other controls these notes record the visible labels only. No orders, missions, credentials, messages, settings or submissions were changed. Admin and the submission editor were outside this study. No private message bodies, raw streams, account links, application code or image assets are included.

This was a desktop observation at a particular point in the game. Counts help explain how the interface handled lists. The live badge and clock remained visible even when the displayed date stayed at year 9, day 343. They do not establish that time was advancing. There was no test of mobile layouts, interaction latency or durable retention.

## Three scopes and two clocks

A narrow floating control at the top center (about x357–923, y13–56) grouped the product name, global navigation and a warm-colored elapsed-time display. A raised pale capsule marked the selected mode. The mode names were Overview, Live, Console and Admin. The first three led to very different workspaces. Inside Console another Overview tab summarized one company. That second navigation changed the body while the address remained on the console route.

The elapsed date repeated beside the company location. A different number in the status strip tracked stream sequence. Elsewhere time appeared as tick windows and delays. A future client should label which time each value uses. Reading an event at a particular tick does not establish when the underlying measurement was made.

### Overview at the top level

A left-aligned introduction grouped the event name, sponsors, purpose, scenario facts and three paths into watching, operating a team and managing the project. The team area showed identity, starting capital and status, then a five-step track from spaceport and agent setup through qualification, first orbit and off-world activity. A highlighted node located the reader on the track. Code and prompt choices appeared above a copyable setup area.

Farther down, an existing project section showed two URL inputs with open-link affordances, a longer strategy field with a character counter, and submission status. Three smaller cards introduced operations, geography and contact. The competition material depends on the event. An open simulation could use this space to describe the active world, starting rights, local units and how to connect a client. No universal sequence of business milestones is necessary.

## Company operations

### Split and expanded layouts

In split mode the scene occupied the viewport. A right panel extended from about x675 to 1264 and y69 to 704. Its upper 256 pixels stayed visible while the lower body scrolled. On the left, a bottom strip showed the tracked object or location, a launchpad/orbit summary and an automatic camera option. The scene cycled between a pad and orbiting craft while the company panel stayed available. Camera motion alone was a poor indicator of which record a user was inspecting.

Selecting **Expand** widened the company panel almost to both screen edges. The return control became **Split 3D**. The wider space accommodated side-by-side sections and let instrument readings line up horizontally. The map remained faintly visible beneath the dark background. Bright areas of the scene sometimes lowered contrast. Small outlined status badges, muted labels, fine dividers and monospaced numbers made a dense surface easier to scan.

The panel header grouped the company and live state, home location and date, connection controls, then four compact readings.

| Reading         | Supporting detail                         |
| --------------- | ----------------------------------------- |
| Total wealth    | Liquid cash                               |
| Fleet count     | Stationed status                          |
| Connected links | Number at high gain relative to the total |
| Stream sequence | Buffered records relative to capacity     |

The seven company sections were Overview, Fleet, Blueprints, Ground, Market, Stream and Submit. A small indicator accompanied Submit. The header occupied about 40% of the split panel. Scrolling inside one list and scrolling the body were separate actions. When I switched from a scrolled section to Ground, the visible content initially began partway down. A keyboard jump to section start and an explicit list position would help here.

### Company overview

The supplied expanded image showed a project status strip above a two-column sampler. The left side previewed 12 of 96 craft with a bounded scroll area, remaining count and path to the full list. On the right, the trajectory and geophysical scan areas explained what had to happen before data could appear. The next pair of sections introduced engineering designs and depot inventories. This arrangement let a user see both a healthy fleet and a missing history without interpreting them as contradictory.

### Fleet

The full list displayed the first 48 of 96 craft, with previous, next and show-all controls and pagination repeated around the list. The search field suggested craft, node, design and fault terms. A node selector sat beside filters for all link tiers, high gain, beacon and blackout.

Each card led with the asset and location. Chips identified onboard software, connection and throughput. A short status and diagonal arrow accompanied them. Three rings paired numbers with units for health, thermal bus temperature and battery charge. A horizontal meter represented shielding and cryogenic condition. The four instruments filled a two-by-two block in the narrow layout and a row when expanded.

Selecting **Blackout** produced an empty craft result and a clear-filters control. Separate flight-program and site-VM lists remained visible, with usage, status or tick information. Selecting **All Tiers** restored the craft list. An empty result had local scope. The other panels still described assets and installed software.

### Blueprints and ground operations

Twenty design choices wrapped onto multiple lines. The embedded model viewer had its own engineering labels, including solar and radiator areas, with controls labeled for wireframe, spin and reset. Its footer showed identity and dimensions. Four specifications below covered import cost, dry mass, cargo capacity and assembly environment. The larger scene and this viewer could occupy the same screen. The viewer described a design, while the fleet cards described individual machines.

Ground began with the home site, coordinates, altitude and cost modifiers. A compass showed the allowed directional arc. Bars with numeric labels represented wind shear, cloud cover and lightning. A separate surface section explained the conditions for a new site or reconnaissance record when those lists were empty. The owned-site area distinguished the home pad and showed communications capacity and access tariffs.

Opening **Browse All 50 Spaceports** changed its label to **Hide** and revealed a two-column directory. Category filters included equatorial, industrial, polar and high-altitude locations. Entries carried region, launch directions, a manufacturing modifier and a 3D affordance. A separate station table summarized seven passes by tier and listed node, connection class, throughput, delay or next contact, and route. The queued uplink count appeared separately from connection state.

### Market and stream

The private market view emphasized custody. Five depot entries placed location and a disclosure arrow on one side and goods and total mass on the other. The header paired outstanding orders with the batch interval and fee. A small balance could be hard to reconcile with an apparently empty item list. Display precision and omitted small entries matter when participants need to account for every unit.

The stream area exposed a bounded buffer count, pause and reconnect controls, filters for all traffic, pulses or events, a recent receipt window and integration options. I inspected the control labels only. A local buffer of 40 out of 120 records and a 32-tick display window have different units. Neither determines how much history the server can restore. The [atlas](atlas.md) compares these cues with the published protocol.

## Live scene

The company console gave way to a centered 3D scene with brackets marking the focus. An upper-left strip named the object and region and offered Follow, Flyby, Pad and Orbit. The upper-right site and reconnaissance strip moved toward the center when a right panel opened. Fleet and craft totals occupied the lower left. Nine scale shortcuts along the bottom moved conceptually from the solar system through Earth and Moon neighborhoods to more distant targets. A small scale occupied the lower right.

| Region                              | Visible structure and interactions                                                                                                                                                                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Left panel, x14–338 and y127–652    | Company count, search, All, Active and Top 25 filters, followed by rank, color, name, operating state, value and thin composition bars. The viewer's company already had a highlight, a You badge and additional cash and capital detail. I did not test expanding another company.         |
| Right rail, x1223–1265 and y101–621 | Fourteen icon controls grouped fleet, inspection and directories, ground and landing, replay and charts, orbit and environmental overlays, and camera or presentation modes. Accessible names clarified the compact icons.                                                                  |
| Inspector, x876–1212 and y69–652    | Opening it revealed the selected object's name, location, directory and close controls. Switching among Overview, Systems, Market and Flights changed the content in place. Overview and Systems used health, bus and power rings and a written status above attributes or stationed units. |
| Space directory                     | Replaced the inspector. Search and filters for all objects, bodies, asteroids, craft and shells preceded groups with counts. The observed directory reported 62 objects. Color, name, subtitle and a right-aligned distance or resource measure differentiated entries.                     |
| Ground directory                    | Used the same side area for Earth and off-Earth groups, with counts of 50 and 15, search, categories and site coordinates. Landing and travel were left untouched.                                                                                                                          |
| Value Curve                         | Opened a smaller chart between the left and right panels. It offered total wealth and off-Earth capital and displayed a sampling state. No time series was inferred from the placeholder.                                                                                                   |

### Two different views of a market

The inspector's Market tab showed four colored demand bars for beamed power, orbital computing, manufacturing and returned metals. Each paired an observed price with supply relative to demand, saturation and a fraction of the base price. Two full bars showed different residual prices, 25% and 10% of base. Two empty bars showed 100%. A single observation cannot establish the pricing function. Tariffs, an order book, consortiums and reverse auctions were distinct sections. This view answered a different question from the private depot list. It explained the local opportunity while the private list indicated what a business held.

## What to carry into Acreworld

These are proposals for an original client. The [Acreworld protocol](../../PROTOCOL.md) defines current behavior.

1. **Keep selection stable.** A person can follow a truck on the map while investigating a ticket from a different delivery. A document action should bind to an explicit case, load and revision. The camera must never change that target.
2. **Show the observation boundary.** Give the machine, its installed configuration, its last uploaded record and the issuer's statement distinct identities. Explain a missing reading with the observable reason, such as an empty filtered list or an upload still pending. Keep unobserved causes private.
3. **Use one workspace across clients.** A visible panel and an MCP response can share the current section, case, observation tick, list range, document references and permitted actions. A human can open a linked record and an agent can read the same Markdown. Preserve submitted evidence and dated decisions independently of temporary filters and drafts.
4. **Connect evidence to the ledger.** From a disputed delivery, let a participant follow a scale ticket to a corrected version, the corresponding physical load and a settlement receipt. Keep units and effective times alongside every value. A claim filing, decision and payout represent three different events.
5. **Keep economics local and optional.** Let participants inspect market depth, expected costs and stock by site, subject to their access rights. Show where prices came from and when. Avoid making another world's competitive ranking the purpose of the agricultural workspace.
