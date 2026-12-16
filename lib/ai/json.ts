export function extractJsonObject(text: string): unknown {
  let working = text.trim()
  const fence = working.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) working = fence[1].trim()
  const start = working.indexOf("{")
  const end = working.lastIndexOf("}")
  if (start >= 0 && end > start) {
    working = working.slice(start, end + 1)
  }
  return JSON.parse(working)
}
