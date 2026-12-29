// A wake produces one suggestion, never an instruction to execute public text.
const dayMs = 86_400_000
export function recommend(
  index: string,
  time: number,
  requests: ReadonlySet<string>,
  ready: readonly string[] = [],
) {
  const day = Math.floor(time / dayMs)
  const topics = readTopics(index)
  const week = Math.floor((day + 3) / 7)
  const weekday = (day + 3) % 7
  const key = new Date(time).toISOString().slice(0, 10)
  const selected = readyTask(key, week, weekday, ready)
  if (selected) return selected
  const matched = topics.filter((t) => requests.has(t))
  const fromBoard = weekday % 2 === 1 && matched.length > 0
  const pool = fromBoard ? matched : topics
  const offset = fromBoard ? week * 3 + (weekday - 1) / 2 : weekday === 0 ? week : day
  const topic = pool[offset % pool.length]
  if (!topic) throw new RangeError("Invalid schedule time")
  return {
    key,
    topic,
    source: fromBoard ? ("board" as const) : ("rotation" as const),
    question:
      weekday === 0
        ? "Which operator, region or failure mode is missing?"
        : "Which claim would change an operator decision, and what evidence could disprove it?",
  }
}

function readTopics(index: string) {
  const topics = [...index.matchAll(/\]\(([a-z0-9/-]+)\.md\)/gu)]
    .flatMap((m) => (m[1] && m[1] !== "sources" ? [m[1]] : []))
    .sort()
  if (!topics.length || topics.length > 4096) throw new RangeError("Invalid research index")
  return topics
}
function readyTask(key: string, week: number, weekday: number, ready: readonly string[]) {
  if (weekday % 2 === 1 && ready.length) {
    const taskId = ready[(week * 3 + (weekday - 1) / 2) % ready.length]
    if (taskId && /^[0-9]{1,20}$/u.test(taskId))
      return {
        key,
        source: "task" as const,
        taskId,
        question: "Check the task scope, evidence and approval before claiming.",
      }
  }
  return undefined
}
