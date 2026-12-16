import { friendlyAiError } from "@/lib/ai/fallback"

export type NdjsonSend = (event: Record<string, unknown>) => void

export function ndjsonResponse(
  run: (send: NdjsonSend, signal: AbortSignal) => Promise<void>,
  signal: AbortSignal
): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false
      const send: NdjsonSend = (event) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
        } catch {
          closed = true
        }
      }
      try {
        await run(send, signal)
      } catch (err) {
        const friendly = friendlyAiError(err)
        send({ type: "error", code: friendly.code, message: friendly.message })
      } finally {
        if (!closed) {
          try {
            controller.close()
          } catch {
            // already closed
          }
        }
      }
    },
    cancel() {
      // Consumer disconnected; request.signal will abort the provider call.
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  })
}

export function jsonError(status: number, error: string, code?: string, extra?: Record<string, unknown>) {
  return Response.json({ error, code: code ?? "error", ...extra }, { status })
}
