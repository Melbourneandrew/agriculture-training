import { Effect, Schema } from "effect"
import { parsePlan, RuleError } from "../step.ts"
import type { Plan } from "../catalog.ts"
import type { Setup } from "../setup.ts"
import type { World } from "../world.ts"
import { insurance } from "../office/screens.ts"
import { incidentApps } from "./incident.ts"
import { erp } from "./erp.ts"
import { dispatch } from "./dispatch.ts"
import { formRequest, type Application, type Request, type Screen } from "./contract.ts"

// Trusted, static composition. The first available app is the default for old clients.
const installed = [insurance, erp, dispatch, ...incidentApps] satisfies readonly Application[]
if (new Set(installed.map((app) => app.id)).size !== installed.length)
  throw new Error("Duplicate application ID")
export function staleApplicationPlan(read: () => World, plan: Plan) {
  return installed.some((a) => a.stale?.(read, plan))
}

export function applications(setup: Setup, seat?: number) {
  return installed.filter((a) => a.available(setup, seat)).map(({ id, title }) => ({ id, title }))
}
function select(setup: Setup, seat: number, id?: string) {
  return installed.find((a) => (id === undefined || id === a.id) && a.available(setup, seat))
}
function lookup(app: Application, page: unknown) {
  if (typeof page !== "string" || !Object.hasOwn(app.pages, page)) return undefined
  return app.pages[page]
}

export function officeScreen(w: World, seat: number, page: string, pending: boolean, id?: string) {
  const f = w.firms[seat]
  const app = select(w.initial.setup, seat, id)
  if (!app || !f) return undefined
  const screen = lookup(app, page)
  if (!screen) return undefined
  const model = app.project(w, seat)
  if (!model) return undefined
  const documents = model.documents
    .map(({ id, title, issuer, tick }) => ({ id, title, issuer, tick }))
    .reverse()
  const fields = screen.fields.map((field) =>
    field.options === "sites" ? { ...field, options: w.initial.setup.sites.map((s) => s.id) } : field,
  )
  return structuredClone({
    tick: w.tick,
    seat,
    app: app.id,
    applications: applications(w.initial.setup, seat),
    cashCents: f.cash,
    revision: model.revision,
    status: model.status,
    feedback: model.feedback,
    menu: Object.entries(app.pages).map(([page, s]) => ({ page, title: s.title })),
    page,
    title: screen.title,
    help: screen.help,
    fields,
    pending,
    documents,
  })
}

export function officeDocument(w: World, seat: number, id: string, app?: string) {
  if (!w.firms[seat]) return undefined
  return select(w.initial.setup, seat, app)
    ?.project(w, seat)
    ?.documents.find((d) => d.id === id)?.markdown
}

function matches(screen: Screen, form: Request["form"]) {
  const keys = Object.keys(form)
  return (
    keys.length === screen.fields.length + 1 &&
    screen.fields.every(
      (f) =>
        Object.hasOwn(form, f.key) && typeof form[f.key] === (f.kind === "number" ? "number" : "string"),
    )
  )
}

// Form translation depends only on the pinned setup and submitted data. Retrying
// after a step must reproduce exactly the original plan, even if stock changed.
export const prepareForm = Effect.fn("Software.prepareForm")(function* (
  setup: Setup,
  seat: number,
  raw: unknown,
) {
  const input = yield* Schema.decodeUnknownEffect(formRequest, { onExcessProperty: "error" })(raw).pipe(
    Effect.mapError(() => new RuleError({ message: "Invalid signed form request." })),
  )
  const app = select(setup, seat, input.app)
  const screen = app && lookup(app, input.form.page)
  if (!screen?.compile || !matches(screen, input.form))
    return yield* new RuleError({ message: "Unknown application, form or fields. Reopen the desk." })
  const action = screen.compile(input)
  if (!action) return yield* new RuleError({ message: "Refresh the report for this tick." })
  return yield* parsePlan({ tick: input.tick, seat, actions: [action, ...(input.alongside ?? [])] })
})
