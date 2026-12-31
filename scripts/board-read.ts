const base = "https://board.melbourneandrew.com/api/board/"
export const channel = "agriculture-training"

export function readyTasks(filters: URLSearchParams) {
  const url = base + "tasks?channel=" + channel + "&limit=25&state=ready&" + filters.toString()
  return readBounded(url, 5000)
}

export function events(after: string) {
  const query = after ? "after=" + encodeURIComponent(after) + "&wait=45" : "last=1"
  return readBounded(base + "events?channel=" + channel + "&" + query, 52000)
}

async function readBounded(url: string, timeout: number): Promise<unknown> {
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(timeout) })
  if (!response.ok || !response.body) throw new Error("Board unavailable")
  const reader = response.body.getReader()
  let body = ""
  let bytes = 0
  const decoder = new TextDecoder("utf-8", { fatal: true })
  try {
    for (let i = 0; i < 256; i++) {
      const chunk = await reader.read()
      if (chunk.done) return JSON.parse(body + decoder.decode()) as unknown
      bytes += chunk.value.length
      if (bytes > 262144) throw new Error("Page too large")
      body += decoder.decode(chunk.value, { stream: true })
    }
    throw new Error("Too many chunks")
  } finally {
    await reader.cancel()
  }
}
