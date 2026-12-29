// A wake produces one suggestion, never an instruction to execute public text.
const dayMs = 86_400_000
export function recommend(index: string, time: number, requests: ReadonlySet<string>) {
  const day = Math.floor(time / dayMs)
  const topics = [...index.matchAll(/\]\(([a-z0-9/-]+)\.md\)/gu)]
    .flatMap((m) => (m[1] && m[1] !== "sources" ? [m[1]] : []))
    .sort()
  if (!topics.length || topics.length > 4096) throw new RangeError("Invalid research index")
  const week = Math.floor((day + 3) / 7)
  const weekday = (day + 3) % 7
  const matched = topics.filter((t) => requests.has(t))
  const fromBoard = weekday % 2 === 1 && matched.length > 0
  const pool = fromBoard ? matched : topics
  const offset = fromBoard ? week * 3 + (weekday - 1) / 2 : weekday === 0 ? week : day
  const topic = pool[offset % pool.length]
  if (!topic) throw new RangeError("Invalid schedule time")
  return {
    key: new Date(time).toISOString().slice(0, 10),
    topic,
    source: fromBoard ? "board" : "rotation",
    question:
      weekday === 0
        ? "Which operator, region or failure mode is missing?"
        : "Which claim would change an operator decision, and what evidence could disprove it?",
  }
}
