import assert from "node:assert/strict"
import test from "node:test"
import { recommend } from "../scripts/research-schedule.ts"

await test("Public requests cannot invent work or monopolize discovery", () => {
  const index = "[A](a.md) [B](b.md) [Register](sources.md)"
  const requests = new Set(["b", "sources", "unknown"])
  const week = Array.from({ length: 7 }, (_, i) =>
    recommend(index, Date.UTC(2026, 11, 28 + i, 8), requests),
  )
  assert.equal(week.filter((x) => x.source === "board").length, 3)
  assert.deepEqual(new Set(week.map((x) => x.topic)), new Set(["a", "b"]))
  assert.deepEqual(week[1], recommend(index, Date.UTC(2026, 11, 29, 8), requests))
  assert.equal(recommend(index, Date.UTC(2026, 11, 29, 8), new Set(["unknown"])).source, "rotation")
})
