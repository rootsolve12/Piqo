import { AlertTriangle, CheckCircle2, Download, FileUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Label, Textarea } from '@/components/ui/input'
import { useImportQuestions } from '../quiz'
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
  const result = useMemo(() => (text.trim() ? parseQuestions(text) : null), [text])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Import questions" description="Each question needs its options and the right answer. Upload a .txt, .md or .csv file, or paste the text from Word or Docs.">
        <div className="grid max-h-[70vh] gap-3 overflow-y-auto">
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
