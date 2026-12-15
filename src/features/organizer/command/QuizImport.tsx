import { AlertTriangle, Bot, CheckCircle2, Download, FileUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Label, Textarea } from '@/components/ui/input'
import { toast } from 'sonner'
import { type ExtractedQuestionDraft, extractQuestions, useImportQuestions } from '../quiz'
import { parseQuestions, TEMPLATE_CSV, TEMPLATE_TEXT } from '../quizImport'

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

/** Load many questions from a text or CSV file (or pasted text), check them, then add the good ones. */
export function QuizImport({ roundId, nextPosition, open, onOpenChange }: { roundId: string; nextPosition: number; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const importer = useImportQuestions(roundId)
  const [reading, setReading] = useState(false)
  const [ai, setAi] = useState<{ file: string; questions: ExtractedQuestionDraft[]; skipped: number } | null>(null)
  const result = useMemo(() => (text.trim() ? parseQuestions(text) : null), [text])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Import questions" description="Each question needs its options and the right answer. Upload a .txt, .md or .csv file, or paste the text from Word or Docs.">
        <div className="grid max-h-[70vh] gap-3 overflow-y-auto">
          <div className="grid gap-2 rounded-lg border bg-primary-soft p-3">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Bot className="size-4" /> Upload a PDF, Word or PowerPoint file and let the AI read the questions
            </p>
            <p className="text-[12px] text-muted-foreground">
              It finds each question and its options. If the file marks the right answer it uses that; if not, it picks one and flags it so you can check. You review everything before it is added.
            </p>
            <label className={`inline-flex h-9 w-fit cursor-pointer items-center gap-2 rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground ${reading ? 'opacity-60' : ''}`}>
              <FileUp className="size-4" /> {reading ? 'Reading the file…' : 'Choose file for AI'}
              <input
                type="file"
                accept=".pdf,.docx,.pptx,.txt,.md,.html"
                className="sr-only"
                disabled={reading}
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (!f) return
                  setReading(true)
                  try {
                    const r = await extractQuestions(roundId, f)
                    setAi({ file: f.name, questions: r.questions, skipped: r.skipped })
                    setText('')
                    setFileName('')
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Could not read that file')
                  } finally {
                    setReading(false)
                  }
                }}
              />
            </label>
          </div>
          {ai && (
            <div className="grid gap-2" aria-live="polite">
              <p className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 className="size-4 text-success" /> {ai.questions.length} {ai.questions.length === 1 ? 'question' : 'questions'} read from {ai.file}
              </p>
              {ai.questions.some((q) => !q.from_file) && (
                <p className="rounded-md bg-warning-soft p-2.5 text-[13px] text-warning">
                  Questions marked “AI chose the answer” had no answer in the file. Check them, and click the right option to change it.
                </p>
              )}
              {ai.skipped > 0 && <p className="text-[13px] text-warning">Part of the file could not be read, so some questions may be missing.</p>}
              <ol className="grid max-h-64 gap-2 overflow-y-auto rounded-md border p-3 text-[13px]">
                {ai.questions.map((q, i) => (
                  <li key={i}>
                    <p className="font-medium">
                      {i + 1}. {q.prompt} {!q.from_file && <span className="rounded bg-warning-soft px-1.5 text-[11px] text-warning">AI chose the answer</span>}
                    </p>
                    <ul className="mt-0.5 grid gap-0.5 pl-4">
                      {q.options.map((o, j) => (
                        <li key={j}>
                          <button
                            type="button"
                            className={`text-left ${j === q.correct_index ? 'font-medium text-success' : 'text-muted-foreground hover:text-foreground'}`}
                            onClick={() => setAi({ ...ai, questions: ai.questions.map((x, k) => (k === i ? { ...x, correct_index: j, from_file: true } : x)) })}
                          >
                            {'ABCDEFGH'[j]}) {o}
                            {j === q.correct_index && ' ✓'}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={importer.isPending || ai.questions.length === 0}
                  onClick={() =>
                    importer.mutate(
                      { drafts: ai.questions.map(({ prompt, options, correct_index, marks }) => ({ prompt, options, correct_index, marks })), startAt: nextPosition },
                      {
                        onSuccess: () => {
                          setAi(null)
                          onOpenChange(false)
                        },
                      },
                    )
                  }
                >
                  Add {ai.questions.length} questions to the quiz
                </Button>
                <Button variant="ghost" onClick={() => setAi(null)}>
                  Discard
                </Button>
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => download('quiz-template.txt', TEMPLATE_TEXT, 'text/plain')}>
              <Download /> Text template
            </Button>
            <Button variant="secondary" size="sm" onClick={() => download('quiz-template.csv', TEMPLATE_CSV, 'text/csv')}>
              <Download /> CSV template
            </Button>
            <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border px-3 text-[13px] font-medium hover:bg-sunken">
              <FileUp className="size-4" /> Choose file
              <input
                type="file"
                accept=".txt,.md,.csv,.tsv,text/plain,text/csv"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  setFileName(f.name)
                  setText(await f.text())
                  e.target.value = ''
                }}
              />
            </label>
            {fileName && <span className="self-center text-[12px] text-muted-foreground">{fileName}</span>}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="qi-text">Or paste the questions</Label>
            <Textarea id="qi-text" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'1. Question text\nA) First option\nB) Second option\nAnswer: B'} />
          </div>
          {result && (
            <div className="grid gap-2" aria-live="polite">
              <p className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 className="size-4 text-success" /> {result.questions.length} {result.questions.length === 1 ? 'question' : 'questions'} read correctly
              </p>
              {result.problems.length > 0 && (
                <div className="rounded-md bg-warning-soft p-3 text-[13px] text-warning">
                  <p className="mb-1 flex items-center gap-2 font-medium">
                    <AlertTriangle className="size-4" /> {result.problems.length} need fixing and will be skipped
                  </p>
                  <ul className="grid gap-0.5">
                    {result.problems.map((p, i) => (
                      <li key={i}>{p.question ? `Question ${p.question}: ` : ''}{p.message}</li>
                    ))}
                  </ul>
                </div>
              )}
              <ol className="grid max-h-56 gap-2 overflow-y-auto rounded-md border p-3 text-[13px]">
                {result.questions.map((q, i) => (
                  <li key={i}>
                    <p className="font-medium">{i + 1}. {q.prompt}</p>
                    <ul className="mt-0.5 grid gap-0.5 pl-4">
                      {q.options.map((o, j) => (
                        <li key={j} className={j === q.correct_index ? 'font-medium text-success' : 'text-muted-foreground'}>
                          {'ABCDEFGH'[j]}) {o}
                          {j === q.correct_index && ' ✓'}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <Button
            disabled={!result || result.questions.length === 0 || importer.isPending}
            onClick={() =>
              result &&
              importer.mutate(
                { drafts: result.questions, startAt: nextPosition },
                {
                  onSuccess: () => {
                    setText('')
                    setFileName('')
                    onOpenChange(false)
                  },
                },
              )
            }
          >
            Add {result?.questions.length ?? 0} questions
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
