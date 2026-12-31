import { App } from "@modelcontextprotocol/ext-apps"
import { z } from "zod"
import { recordReader } from "./records.ts"

const app = new App({ name: "Acreworld Farm Office", version: "1.0.0" }, {})
const pageName = z.string().min(1)
const screenSchema = z.object({
  scope: z.string().min(1),
  app: z.string().min(1),
  applications: z.array(z.object({ id: z.string().min(1), title: z.string() })),
  tick: z.int(),
  revision: z.int(),
  seat: z.int(),
  cashCents: z.int(),
  page: pageName,
  title: z.string(),
  help: z.string(),
  feedback: z.string(),
  status: z.string(),
  pending: z.boolean(),
  menu: z.array(z.object({ page: pageName, title: z.string() })),
  fields: z.array(
    z.object({
      key: z
        .string()
        .regex(/^[a-z][a-zA-Z0-9_-]*$/)
        .refine((key) => key !== "page"),
      label: z.string(),
      kind: z.enum(["text", "number"]),
      options: z.array(z.string()).optional(),
    }),
  ),
  documents: z.array(z.object({ id: z.string(), title: z.string(), issuer: z.string(), tick: z.int() })),
})
type Screen = z.infer<typeof screenSchema>
type Page = Screen["page"]
type Field = Screen["fields"][number]
type Values = Record<string, string | number>
type Review = { screen: Screen; values: Values }

function node(id: string) {
  const found = document.getElementById(id)
  if (!found) throw new Error("Missing office control")
  return found
}
const button = (id: string) => node(id) as HTMLButtonElement
const record = recordReader(node("document"), button("source"))
const signed = node("signed") as HTMLInputElement
const form = node("filing") as HTMLFormElement
const fieldset = node("fields") as HTMLFieldSetElement
const drafts = new Map<Page, Map<string, string>>()
let current: Screen | undefined
let review: Review | undefined
let busy = false
let generation = 0
let locked = false
let selected: string | undefined
const count = (n: number) => n.toLocaleString("en-US")
function set(id: string, text: string) {
  node(id).textContent = text
}
function message(text: string, error = false) {
  set("notice", text)
  node("notice").dataset.error = String(error)
}
function focus(id: string) {
  node(id).focus({ preventScroll: true })
  node(id).scrollIntoView({ block: "nearest" })
}
function display(id: string, show: boolean) {
  node(id).hidden = !show
}
function controls() {
  const blocked = busy || locked || !!current?.pending
  button("refresh").disabled = busy || !current
  for (const b of document.querySelectorAll<HTMLButtonElement>(
    "#apps button, #menu button, #desk button, #records button, #all, #back",
  ))
    b.disabled = busy
  fieldset.disabled = blocked
  button("review").disabled = blocked
  signed.disabled = blocked
  button("submit").disabled = blocked || !signed.checked || !review
}
function preview(next?: Review) {
  if (!next) {
    node("answers").replaceChildren()
    set("terms", "")
  }
  review = next
  signed.checked = false
  display("preview", !!next)
  display("fields", !next)
  display("edit", !next)
  controls()
}
function addButton(id: string, title: string, run: () => void) {
  const b = document.createElement("button")
  b.type = "button"
  b.textContent = title
  b.addEventListener("click", run)
  node(id).append(b)
  return b
}
function switcher(s: Screen) {
  const apps = node("apps")
  apps.replaceChildren()
  set("heading", s.applications.find((item) => item.id === s.app)?.title ?? "Farm office")
  display("apps", s.applications.length > 1)
  for (const item of s.applications) {
    const b = addButton("apps", item.title, () => {
      openPage("desk", item.id)
    })
    b.dataset.app = item.id
    if (item.id === s.app) b.setAttribute("aria-current", "true")
  }
}
function navigation(s: Screen) {
  const home = s.page === "desk"
  display("menu", !home)
  display("desk", home)
  node("menu").replaceChildren()
  node("desk").replaceChildren()
  for (const [index, item] of s.menu.entries()) {
    if (home && item.page === "desk") continue
    const title = item.page === "desk" ? "Desk" : item.title
    const b = addButton(home ? "desk" : "menu", title, () => {
      openPage(item.page, s.app)
    })
    b.dataset.page = item.page
    if (item.page === s.page) b.setAttribute("aria-current", "page")
    if (home) {
      const marker = document.createElement("span")
      marker.textContent = String(index).padStart(2, "0")
      b.prepend(marker)
    }
  }
}
function control(field: Field) {
  if (field.kind === "text" && field.options) {
    const select = document.createElement("select")
    select.append(new Option("Choose…", ""))
    for (const choice of field.options) select.append(new Option(choice, choice))
    return select
  }
  const input = document.createElement("input")
  input.type = field.kind
  input.spellcheck = false
  input.autocapitalize = "off"
  if (field.kind === "number") {
    input.step = "1"
    input.inputMode = "numeric"
  }
  return input
}
function renderFields(s: Screen) {
  fieldset.replaceChildren()
  display("filing", s.fields.length > 0)
  const values = drafts.get(s.page) ?? new Map<string, string>()
  drafts.set(s.page, values)
  for (const field of s.fields) {
    const label = document.createElement("label")
    label.className = "field"
    label.textContent = field.label
    const input = control(field)
    input.name = field.key
    input.required = true
    input.value = values.get(field.key) ?? ""
    input.addEventListener("input", () => {
      input.setCustomValidity("")
      values.set(field.key, input.value)
    })
    label.append(input)
    fieldset.append(label)
  }
}
function documentList() {
  selected = undefined
  record("")
  display("reader", false)
  display("records", true)
}
function renderRecords(s: Screen) {
  const records = node("records")
  records.replaceChildren()
  set("count", count(s.documents.length))
  if (!s.documents.some((d) => d.id === selected)) documentList()
  if (!s.documents.length) records.textContent = "No records have been issued yet."
  for (const d of s.documents) {
    const b = addButton("records", d.title, () => {
      readDocument(d.id, s.app)
    })
    const meta = document.createElement("small")
    meta.textContent = d.issuer + " · Tick " + count(d.tick)
    const id = document.createElement("code")
    id.textContent = d.id
    b.append(meta, id)
  }
}
function show(s: Screen) {
  if (current?.seat !== s.seat || current.scope !== s.scope || current.app !== s.app) {
    drafts.clear()
    documentList()
  } else if (current.revision !== s.revision) documentList()
  current = s
  locked = false
  set("seat", String(s.seat))
  set("tick", count(s.tick))
  set("cash", count(s.cashCents) + " ¢")
  set("status", s.status)
  set("title", s.title)
  set("revision", "Rev " + String(s.revision))
  set("help", s.help)
  set("feedback", s.feedback)
  display("feedback", !!s.feedback)
  display("summary", true)
  display("workspace", true)
  display("pending", s.pending)
  switcher(s)
  navigation(s)
  renderFields(s)
  renderRecords(s)
  preview()
  message("")
}

// Any new host tool result invalidates all replies to commands from the previous view.
function run(task: (active: () => boolean) => Promise<void>, failure: string) {
  if (busy) return
  busy = true
  controls()
  message("Contacting the farm office…")
  const request = ++generation
  const active = () => request === generation
  void task(active)
    .catch(() => {
      if (active()) message(failure, true)
    })
    .finally(() => {
      if (!active()) return
      busy = false
      controls()
    })
}
function openPage(page: Page, application: string) {
  run(async (active) => {
    const result = await app.callServerTool({
      name: "office_open",
      arguments: { page, app: application },
    })
    if (!active()) return
    if (result.isError) throw new Error()
    const next = screenSchema.parse(result.structuredContent)
    if (next.page !== page || next.app !== application) throw new Error()
    show(next)
    focus("title")
  }, "This page is unavailable. Check access or refresh the office.")
}
function readDocument(id: string, application: string) {
  run(async (active) => {
    const result = await app.callServerTool({
      name: "office_document",
      arguments: { id, app: application },
    })
    if (!active()) return
    const first = result.content[0]
    if (result.isError || first?.type !== "text") throw new Error()
    selected = id
    // An issuer's Markdown is data. No HTML interpretation, links or remote requests.
    record(first.text)
    display("records", false)
    display("reader", true)
    message("")
    focus("document")
  }, "This record could not be opened. Refresh the office to check availability.")
}
function reviewFiling(s: Screen) {
  const values: Values = {}
  const answers = node("answers")
  answers.replaceChildren()
  for (const f of s.fields) {
    const input = fieldset.elements.namedItem(f.key)
    if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement)) return
    const value =
      input instanceof HTMLInputElement && f.kind === "number" ? input.valueAsNumber : input.value.trim()
    if (value === "" || (typeof value === "number" && !Number.isSafeInteger(value))) {
      input.setCustomValidity("Enter a valid value.")
      input.reportValidity()
      return
    }
    values[f.key] = value
    const row = document.createElement("div")
    const title = document.createElement("dt")
    const answer = document.createElement("dd")
    title.textContent = f.label
    answer.textContent = String(value)
    row.append(title, answer)
    answers.append(row)
  }
  set(
    "terms",
    s.title +
      " uses the entire turn for seat " +
      String(s.seat) +
      " at tick " +
      String(s.tick) +
      ". Once queued, this plan cannot be changed. The action can still be declined at execution.",
  )
  preview({ screen: s, values })
  focus("signed")
}

function queue(r: Review) {
  const s = r.screen
  if (busy || locked || s.pending || current !== s || !signed.checked) return
  // An interrupted request may have committed. Re-read before allowing any retry.
  locked = true
  signed.checked = false
  run(async (active) => {
    const result = await app.callServerTool({
      name: "office_submit",
      arguments: {
        app: s.app,
        tick: s.tick,
        revision: s.revision,
        signed: true,
        form: { page: s.page, ...r.values },
      },
    })
    if (!active()) return
    const first = result.content[0]
    if (result.isError || first?.type !== "text") throw new Error()
    z.object({ ok: z.literal(true) }).parse(JSON.parse(first.text) as unknown)
    drafts.delete(s.page)
    show({ ...s, pending: true, feedback: "" })
    message("Action queued. Check its outcome after the next tick.")
    node("notice").scrollIntoView({ block: "nearest" })
  }, "Submission unconfirmed. Refresh and check for a pending plan or receipt before signing again.")
}
// Hosts often sandbox MCP views without allow-forms. No browser form submission.
button("review").onclick = () => {
  if (
    current &&
    !busy &&
    !locked &&
    !current.pending &&
    !review &&
    HTMLFormElement.prototype.reportValidity.call(form)
  )
    reviewFiling(current)
}
fieldset.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) {
    e.preventDefault()
    button("review").click()
  }
})
form.addEventListener("submit", (e) => {
  e.preventDefault()
})
signed.addEventListener("change", controls)
button("submit").onclick = () => {
  if (review) queue(review)
}
button("back").onclick = () => {
  preview()
  focus("title")
}
button("refresh").onclick = () => {
  if (current) openPage(current.page, current.app)
}
button("context").onclick = () => {
  focus(selected ? "document" : "documents")
}
button("return").onclick = () => {
  focus("title")
}
button("all").onclick = () => {
  documentList()
  focus("documents")
}

app.addEventListener("toolresult", (result: unknown) => {
  generation++
  busy = false
  const parsed = z
    .object({ structuredContent: screenSchema, isError: z.boolean().optional() })
    .safeParse(result)
  if (!parsed.success || parsed.data.isError) {
    locked = true
    current = undefined
    drafts.clear()
    documentList()
    fieldset.replaceChildren()
    preview()
    for (const id of ["apps", "summary", "workspace"]) display(id, false)
    for (const id of [
      "apps",
      "menu",
      "desk",
      "records",
      "seat",
      "tick",
      "cash",
      "status",
      "title",
      "help",
      "revision",
      "feedback",
      "count",
    ])
      node(id).replaceChildren()
    set("heading", "Farm office")
    message("This application is unavailable. Reopen the farm office through Acreworld’s MCP.", true)
    return
  }
  show(parsed.data.structuredContent)
})
void app
  .connect()
  .then(() => {
    controls()
  })
  .catch(() => {
    message("The farm office could not connect. Reopen it through Acreworld’s MCP.", true)
  })
