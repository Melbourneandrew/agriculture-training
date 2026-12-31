# Adding business software to Acreworld

An application gives a participant a way to **read records, make a decision and act on the world**. The world still owns quantities, rights, time and money. Adding a sales screen should never create a second settlement rule.

The [opportunity map](../research/business-software.md) covers 37 workflows. Three applications now exercise this design through the same game MCP connection.

| ID | What the participant does | Source of truth | Availability |
|---|---|---|---|
| `erp` | Buy and sell stock, release production jobs, order maintenance, check inventory, equipment, fills and receivables | [Existing commands and the seat observation](../src/domain/software/erp.ts) | Every current world |
| `dispatch` | Compare routes, carrier offers and truck capacity, ship goods, publish freight rates, reposition, refuel and repair | [Fleet actions and title-aware manifests](../src/domain/software/dispatch.ts) | Every current world. A route or a suitable vehicle may still be unavailable. |
| `insurance` | Program a yield monitor, bind coverage, correct a ticket, request an inspection and claim a loss | [An issued file and persistent case per seat](../src/domain/office/screens.ts) | Worlds with `setup.office` |

[ERP preview](../research/interface/office-erp.png) · [Dispatch preview](../research/interface/office-dispatch.png) · [Insurance preview](../research/interface/office-claim.png)

## Decision and precedents

The [Business Central page model](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/developer/devenv-pages-overview) separates the device-independent description of a page from its rendering and distinguishes dashboards, documents and worksheets. The [MCP Apps extension](https://modelcontextprotocol.io/extensions/apps/overview) lets an embedded interface ask its host to call tools on the existing connection. We use a small TypeScript page description and a single embedded client. The same descriptions drive a text agent without a browser. The [interface study](../research/interface/atlas.md) explains why relevant evidence should remain visible while drafting an action.

A trusted static directory is enough for now. Shipping each app with the code gives us compile-time action checks, reviewable imports and deterministic paths. Running participant-supplied modules in the Worker would give them far more authority than the limited equipment recorder needs. YAML can activate a modeled institution through validated setup. There is no dynamic code loading, general scripting runtime or privileged player plugin API.

### Choose the smallest implementation

1. Use the existing API for an isolated observation or command. Forecasting, route optimization and agent strategy belong in the participant's software.
2. For comparisons and recurrent operations, build a **report application**. Its callback sees the ordinary participant observation. The renderer supplies menus, fields, dropdowns, keyboard navigation, a records drawer, review and signature. An operation compiles to an existing action.
3. For a persistent right, dispute, deadline or issuer decision, introduce a **domain case**. Define its opening state, action schema, receipts, tick ordering, projection and invariants. Then add a thin application over it. The insurer keeps its own evidence thresholds and deadlines. The common engine has no knowledge of a claim.

## Trace a submission

```text
MCP caller or embedded client
  → office_open(app, page) → seat projection and current field descriptions
  → office_document(app, id) → seat and application scoped Markdown
  → office_submit(app, tick, revision, signed, form, alongside?)
  → decode signed request → look up registered form → compile first action
  → parsePlan together with alongside actions
  → same Durable Object transaction as submit_plan
  → normal tick, receipts, journal and replay
```

- [Contract](../src/domain/software/contract.ts) defines fields, page constructors, a report adapter and a typed submission envelope. The `operation` builder derives keys and the numeric versus text distinction from the native action. A selected option is still checked by the action schema.
- [Registry](../src/domain/software/registry.ts) selects a registered app and page. It rejects unknown names, prototype properties, desk submissions and surplus fields. A registered compiler chooses the action kind. The participant cannot supply an overriding `type` in a form. `alongside` remains the existing explicitly supplied extra action list.
- [Worker](../src/runtime/office.ts) binds every call to a credential-derived seat. [Storage](../src/runtime/storage.ts) serializes both submission paths against one seat/tick key. Identical retries match the canonical plan before the new-plan revision check. A different plan cannot replace it. An application's review checkbox is a simulated attestation, never a source of permission.
- [Renderer](../ui/office.ts) knows no installed IDs, page list or insurance rules. It resets drafts and signed review when the world, application or seat changes and ignores superseded requests. [Records](../ui/records.ts) display simple tables and support a plain Markdown view. All cell contents are text.
- A reported sale can fill partially or expire. Review the private history before assuming that admission, execution, arrival and payment coincide. The latest feedback is a convenience for one frame.

## Implement an application over existing commands

For example, this optional cash desk could live at `src/domain/software/treasury.ts`. This is an extension example, outside the installed set. No new borrowing rule is required.

```ts
import { desk, operation, reports, table } from "./contract.ts"

export const treasury = reports(
  "treasury",
  "Treasury",
  {
    desk: desk("Cash position", "Compare available cash, outstanding debt and maturity dates."),
    draw: operation("borrow", "Draw credit", "Check the credit limit before signing.", {
      cents: "Draw (cents)",
    }),
    repay: operation("repay", "Repay", "Repayment consumes available cash.", {
      cents: "Repayment (cents)",
    }),
  },
  ({ firm }) => ({
    status: String(firm.debt) + " cents outstanding",
    reports: [
      {
        name: "maturities",
        title: "Funded receivables",
        body: table(["Due tick", "Cents"], firm.receipts.map(r => [r.due, r.cents])),
      },
    ],
  }),
)
```

Import the module in [registry.ts](../src/domain/software/registry.ts) and append it to `installed`. No change to Worker routes, the MCP tool set, UI or tick loop is needed. Choose a stable unique app ID. Keep the `desk` page and use short unique record names within a report. List only fields that the participant must fill. Optional command parameters may be left out entirely to use simulation defaults. The current renderer handles text, finite text choices and whole numbers. Extend the shared field vocabulary before adding structured line editors or file controls.

Keep every report's units explicit. Inventory converts internal quarter-ticks to ambient ticks. Goods on a carrier's vehicle are included in inventory only for their owner. Two equal amounts with the same maturity remain two receivables. A current report ID contains seat, application, tick and name. After advancing, request the new report instead of interpreting a reused URL as an immutable snapshot. Participants can preserve authorized copies. Reports are generated from the current observation on demand and do not grow the world snapshot.

## Implement a case with obligations

A new case needs more than a form. For example, a purchase order that allows inspection would have a committed line quantity, delivered and accepted quantities, a disputed balance, due dates and named parties. Use a separate action for accepting a delivery. Check title, document lineage and remaining quantity before changing obligations. A preexisting spot sale has already committed payment. Never collect it again through an invoice.

Keep the state machine in its owning domain and expose an `Application` as [insurance](../src/domain/office/screens.ts) does. Its projection and availability functions are trusted code. Return only the authorized records. The optional `stale` hook checks the first case revision in a new plan using a lazy snapshot. Each later action checks the then-current state at execution. An issued document has a stable ID and effective tick. Corrections append and reference what they supersede. The [shared document constructor](../src/domain/documents.ts) controls formatting only. Authority and retention belong to the issuer.

A new causal rule calls for a ruleset and replay decision. These two new report applications require no migration. Their actions, records of execution and physical outcomes use 0.6 semantics. The operator log reproduces the business actions but does not record which tab was open, unsent text or which equivalent client submitted the plan.

## Verification and limits

I also compiled the Treasury example above in a disposable copy. Registering the module exposed the draw form and compiled a 200-cent request to `borrow`. The opening cash of 10,000 cents became 10,200 after one step. This trial used the local engine and changed only the example module and the registration list.

The [cross-application test](../test/software.test.ts) compares every state field after dispatch by form versus native action and checks title and custody. The [MCP smoke test](../scripts/smoke.ts) submits ERP procurement with other commands, checks canonical retry after advancement, rejects changed plans and cross-application reads, and replays the existing claim. Run the [repository checks](../AGENTS.md) with a local Worker.

In a sandboxed Chrome iframe bridged to the local Worker, seat zero in [Harvest](../worlds/harvest.yaml) offered 12 grain units at 184 cents. Ten filled, creating 1,840 cents receivable. At tick one the same firm dispatched eight of the remaining units to port. ERP showed 32 units on hand and eight in transit at tick two. This is a synthetic trace. The issuer-based claim example uses a different world.

The first version generates all reports of an application when opening a screen or a record. For large histories, measure report generation and add lazy bodies and cursors. Production host compatibility, delegated access, co-signing, arbitrary document uploads, supplier invoicing, warehouse liens and separate books for different legal entities remain outside this implementation.

## Cross-application example

[Valley Dairy](../worlds/incidents/README.md) shares one depot between Dispatch, ERP, Monitoring, Response and Claims. The latter three use the covered seat's private projection in [incident.ts](../src/domain/software/incident.ts). The domain owns service periods, charges, evidence, physical protection and filing. Cold cover reconciles awards and payment. The [study](../scripts/incident-study.ts) supplies intervention strategies externally. Adding a new scenario with these rules only requires a manifest.
