// A small presentation layer for issuer records. Unrecognized markup stays literal.
function cells(line: string): string[] {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim())
}

function tableData(lines: string[]) {
  if (lines.length < 2 || !lines.every((line) => line.startsWith("|") && line.endsWith("|"))) return
  const [columns, rule, ...rows] = lines.map(cells)
  if (!columns || !rule || rule.length !== columns.length) return
  if (!rule.every((value) => /^:?-+:?$/.test(value))) return
  if (!rows.every((row) => row.length === columns.length)) return
  return { columns, rows }
}

function buildTable({ columns, rows }: NonNullable<ReturnType<typeof tableData>>) {
  const frame = document.createElement("div")
  frame.className = "report-grid"
  frame.tabIndex = 0
  frame.setAttribute("role", "region")
  frame.setAttribute("aria-label", "Table with columns " + columns.join(", "))
  const table = document.createElement("table")
  const header = table.createTHead().insertRow()
  const numeric = columns.map((_, i) =>
    rows.every((row) => /^(?:-?\d+(?:\.\d+)?|—)$/.test(row[i] ?? "")),
  )
  for (const [index, name] of columns.entries()) {
    const th = document.createElement("th")
    th.scope = "col"
    th.textContent = name
    if (numeric[index]) th.className = "numeric"
    header.append(th)
  }
  const body = table.createTBody()
  for (const row of rows) {
    const tr = body.insertRow()
    for (const [index, value] of row.entries()) {
      const cell = tr.insertCell()
      cell.textContent = value
      if (numeric[index]) cell.className = "numeric"
    }
  }
  frame.append(table)
  return frame
}

function block(text: string) {
  const parsed = tableData(text.split("\n"))
  if (parsed) return buildTable(parsed)
  const title = text.startsWith("# ")
  const line = document.createElement(title ? "h3" : "p")
  line.textContent = title ? text.slice(2) : text
  return line
}

export function recordReader(target: HTMLElement, toggle: HTMLButtonElement) {
  let source = ""
  function display(raw: boolean) {
    toggle.setAttribute("aria-pressed", String(raw))
    toggle.textContent = raw ? "Show report" : "View Markdown"
    target.classList.toggle("source", raw)
    if (raw) target.textContent = source
    else
      target.replaceChildren(
        ...source
          .split(/\r?\n\r?\n/)
          .filter(Boolean)
          .map(block),
      )
    target.scrollTop = 0
  }
  toggle.onclick = () => {
    display(!target.classList.contains("source"))
  }
  return (record: string) => {
    source = record
    display(false)
  }
}
