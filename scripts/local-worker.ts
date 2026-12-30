import { z } from "zod"

export const root = new URL(process.env.BASE_URL ?? "http://127.0.0.1:8787")
if (!["localhost", "127.0.0.1", "[::1]"].includes(root.hostname)) throw new Error("Use a local Worker")
export const key = () => z.string().min(1).parse(process.env.ADMIN_KEY)

export async function post(route: string, body: unknown): Promise<unknown> {
  const r = await fetch(new URL("/worlds" + route, root), {
    method: "POST",
    headers: { Authorization: "Bearer " + key(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  })
  if (!r.ok) throw new Error("Worker rejected operation, HTTP " + String(r.status))
  return r.json()
}
