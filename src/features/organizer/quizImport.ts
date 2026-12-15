import type { QuestionDraft } from './quiz'

export type ImportProblem = { question: number; message: string }
export type ImportResult = { questions: QuestionDraft[]; problems: ImportProblem[] }

const LETTERS = 'ABCDEFGH'
const QUESTION_START = /^\s*(?:q(?:uestion)?\s*)?(\d{1,3})\s*[.):\-–]\s*(.*)$/i
const OPTION = /^\s*\(?([A-Ha-h])\s*[.):\-–]\s*(.+)$/
const ANSWER = /^\s*(?:correct\s+)?(?:answer|ans|correct)\s*[:=\-–]\s*(.+)$/i
const MARKS = /^\s*(?:marks?|points?)\s*[:=\-–]\s*(\d{1,3})\s*$/i

function clean(s: string) {
  return s.replace(/\s+/g, ' ').trim()
}

/** Match an answer written as a letter ("B", "b)"), a 1-based number, or the text of one option. */
function resolveAnswer(raw: string, options: string[]): number {
  const a = raw.trim().replace(/^\(|\)$|[.)]$/g, '').trim()
  if (/^[A-Ha-h]$/.test(a)) {
    const i = LETTERS.indexOf(a.toUpperCase())
    return i < options.length ? i : -1
  }
  const byText = options.findIndex((o) => clean(o).toLowerCase() === clean(raw).toLowerCase())
  if (byText >= 0) return byText
  if (/^\d$/.test(a)) {
    const i = Number(a) - 1
    return i >= 0 && i < options.length ? i : -1
  }
  return -1
}

function finish(n: number, prompt: string[], options: string[], answer: string | null, marks: number, out: ImportResult) {
  const text = clean(prompt.join(' '))
  const fail = (message: string) => out.problems.push({ question: n, message })
  if (!text) return fail('The question text is empty.')
  if (options.length < 2) return fail('Needs at least two answer options.')
  if (options.length > 8) return fail('More than eight options.')
  if (answer === null) return fail('No answer given. Add a line like “Answer: B”.')
  const idx = resolveAnswer(answer, options)
  if (idx < 0) return fail(`The answer “${answer}” does not match any option.`)
  out.questions.push({ prompt: text, options, correct_index: idx, marks })
}

/** Plain text: numbered questions, lettered options, an "Answer:" line, and an optional "Marks:" line. */
export function parseTextQuestions(input: string): ImportResult {
  const out: ImportResult = { questions: [], problems: [] }
  let n = 0
  let cur: { prompt: string[]; options: string[]; answer: string | null; marks: number } | null = null
  const flush = () => {
    if (cur) finish(n, cur.prompt, cur.options, cur.answer, cur.marks, out)
    cur = null
  }
  for (const line of input.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) continue
    const ans = ANSWER.exec(line)
    const marks = MARKS.exec(line)
    const opt = OPTION.exec(line)
    const q = QUESTION_START.exec(line)
    if (cur && ans) cur.answer = ans[1]
    else if (cur && marks) cur.marks = Math.min(100, Math.max(1, Number(marks[1])))
    else if (cur && opt && (cur.options.length > 0 || !q) && opt[1].toUpperCase() === LETTERS[cur.options.length]) cur.options.push(clean(opt[2]))
    else if (q && (!cur || cur.options.length > 0 || cur.answer !== null)) {
      flush()
      n += 1
      cur = { prompt: [q[2]], options: [], answer: null, marks: 1 }
    } else if (cur && cur.options.length === 0) cur.prompt.push(line)
    else if (cur && cur.options.length > 0 && cur.answer === null) cur.options[cur.options.length - 1] += ` ${clean(line)}`
    else if (!cur) {
      n += 1
      cur = { prompt: [line], options: [], answer: null, marks: 1 }
    }
  }
  flush()
  return out
}

/** Split one CSV line, honouring double quotes. */
function csvRow(line: string, sep: string): string[] {
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === sep) {
      cells.push(cell)
      cell = ''
    } else cell += c
  }
  cells.push(cell)
  return cells.map((c) => c.trim())
}

/** CSV or TSV with a header row: question, option A to H (or "a".."h"), answer, and optionally marks. */
export function parseCsvQuestions(input: string): ImportResult {
  const out: ImportResult = { questions: [], problems: [] }
  const lines = input.replace(/\r/g, '').split('\n').filter((l) => l.trim())
  if (lines.length < 2) return out
  const sep = lines[0].includes('\t') ? '\t' : ','
  const head = csvRow(lines[0], sep).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''))
  const col = (names: string[]) => head.findIndex((h) => names.includes(h))
  const qi = col(['question', 'q', 'prompt'])
  const ai = col(['answer', 'ans', 'correct', 'correctanswer'])
  const mi = col(['marks', 'mark', 'points'])
  const optionCols = Array.from({ length: 8 }, (_, i) => col([`option${LETTERS[i].toLowerCase()}`, LETTERS[i].toLowerCase(), `opt${LETTERS[i].toLowerCase()}`, `option${i + 1}`])).filter((i) => i >= 0)
  if (qi < 0 || ai < 0 || optionCols.length < 2) {
    out.problems.push({ question: 0, message: 'The header row needs columns: question, option A, option B (and more), answer. Optional: marks.' })
    return out
  }
  lines.slice(1).forEach((line, k) => {
    const cells = csvRow(line, sep)
    const options = optionCols.map((i) => cells[i] ?? '').filter(Boolean)
    const marks = mi >= 0 ? Math.min(100, Math.max(1, Number(cells[mi]) || 1)) : 1
    finish(k + 1, [cells[qi] ?? ''], options, cells[ai]?.trim() ? cells[ai] : null, marks, out)
  })
  return out
}

/** Pick a parser by looking at the text itself, so pasted and uploaded files both work. */
export function parseQuestions(input: string): ImportResult {
  const first = input.trim().split('\n')[0]?.toLowerCase() ?? ''
  const looksTabular = /question|prompt/.test(first) && /(,|\t)/.test(first) && /answer|ans|correct/.test(first)
  return looksTabular ? parseCsvQuestions(input) : parseTextQuestions(input)
}

export const TEMPLATE_TEXT = `1. What does CPU stand for?
A) Central Processing Unit
B) Computer Personal Unit
C) Central Program Utility
D) Control Process Unit
Answer: A
Marks: 1

2. Which keyword declares a constant in JavaScript?
A) var
B) let
C) const
D) static
Answer: C
`

export const TEMPLATE_CSV = `question,option A,option B,option C,option D,answer,marks
What does CPU stand for?,Central Processing Unit,Computer Personal Unit,Central Program Utility,Control Process Unit,A,1
Which keyword declares a constant in JavaScript?,var,let,const,static,C,1
`
