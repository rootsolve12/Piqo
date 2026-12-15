// Turns the model's reply into clean multiple-choice questions. Anything malformed is dropped, never guessed at.

export type ExtractedQuestion = { prompt: string; options: string[]; answer: number; fromFile: boolean }

const MAX_QUESTIONS = 100

/** Pull the first JSON object out of whatever the model returned. */
function firstJson(out: unknown): unknown {
  const raw: unknown = (out as { response?: unknown } | null)?.response ?? out
  if (typeof raw !== 'string') return raw
  const a = raw.indexOf('{')
  const b = raw.lastIndexOf('}')
  if (a < 0 || b <= a) return null
  try {
    return JSON.parse(raw.slice(a, b + 1))
  } catch {
    return null
  }
}

export function normalizeQuestions(out: unknown): ExtractedQuestion[] {
  const root = firstJson(out) as { questions?: unknown } | null
  const list = Array.isArray(root?.questions) ? (root.questions as unknown[]) : []
  const result: ExtractedQuestion[] = []
  const seen = new Set<string>()
  for (const item of list) {
    const q = item as { prompt?: unknown; options?: unknown; answer?: unknown; from_file?: unknown }
    const prompt = typeof q.prompt === 'string' ? q.prompt.replace(/\s+/g, ' ').trim() : ''
    const options = Array.isArray(q.options) ? q.options.map((o) => (typeof o === 'string' || typeof o === 'number' ? String(o).replace(/\s+/g, ' ').trim() : '')) : []
    const answer = typeof q.answer === 'number' ? q.answer : Number.NaN
    if (!prompt || options.length < 2 || options.length > 8 || options.some((o) => !o)) continue
    if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) continue
    if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) continue
    const key = prompt.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ prompt, options, answer, fromFile: q.from_file === true })
    if (result.length >= MAX_QUESTIONS) break
  }
  return result
}

/** Split long text into pieces the model can answer in one go, cutting at line breaks. */
export function chunkText(text: string, size = 5000, max = 8): string[] {
  const chunks: string[] = []
  let cur = ''
  for (const line of text.split(/\r?\n/)) {
    if (cur.length + line.length + 1 > size && cur) {
      chunks.push(cur)
      cur = ''
    }
    cur += `${line}\n`
  }
  if (cur.trim()) chunks.push(cur)
  return chunks.slice(0, max)
}
