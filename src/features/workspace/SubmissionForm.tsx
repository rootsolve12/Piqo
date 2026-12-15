import { Paperclip, Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { FieldError, Input, Label, Textarea } from '@/components/ui/input'
import { formatDateTime } from '@/lib/dates'
import type { Round, Submission } from '@/lib/database.types'
import { useSaveSubmission } from './api'
import { type SubmittedFile, openSubmittedFile, uploadSubmissionFile } from './files'

export function SubmissionForm({
  round,
  registrationId,
  existing,
}: {
  round: Round
  registrationId: string
  existing?: Submission
}) {
  const [content, setContent] = useState(existing?.content ?? '')
  const [links, setLinks] = useState<Submission['links']>(existing?.links.length ? existing.links : [{ url: '' }])
  const [files, setFiles] = useState<SubmittedFile[]>(existing?.files ?? [])
  const [uploading, setUploading] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string>()
  const save = useSaveSubmission(registrationId)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const cleaned = links.map((l) => ({ ...l, url: l.url.trim() })).filter((l) => l.url)
    if (cleaned.some((l) => !/^https?:\/\//.test(l.url))) return setError('Links must start with https://')
    if (!content.trim() && cleaned.length === 0 && files.length === 0) return setError('Attach a PDF or document, or add a note or link')
    setError(undefined)
    save.mutate({ roundId: round.id, existing, content: content.trim(), links: cleaned, files })
  }

  async function onPick(list: FileList | null) {
    if (!list?.length) return
    setUploading(true)
    try {
      const added: SubmittedFile[] = []
      for (const f of Array.from(list)) added.push(await uploadSubmissionFile(registrationId, round.id, f))
      setFiles((cur) => [...cur, ...added])
      toast.success(added.length === 1 ? 'File attached. Press Submit to save.' : `${added.length} files attached. Press Submit to save.`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not upload that file')
    } finally {
      setUploading(false)
      if (picker.current) picker.current.value = ''
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="content">Your submission</Label>
        <Textarea
          id="content"
          rows={5}
          placeholder="A short note about what you’re submitting. Put the full pitch in your file."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Your files, reviewed first (PDF, PPTX, DOCX or text, up to 25 MB each)</legend>
        {files.map((f, i) => (
          <div key={f.path} className="flex items-center gap-2 text-sm">
            <Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <button type="button" className="min-w-0 flex-1 truncate text-left text-primary hover:underline" onClick={() => void openSubmittedFile(f).catch((e: Error) => toast.error(e.message))}>
              {f.name}
            </button>
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>
              <Trash2 />
            </Button>
          </div>
        ))}
        <input
          ref={picker}
          type="file"
          multiple
          accept=".pdf,.pptx,.docx,.txt,.md,.html,.png,.jpg,.jpeg,.zip"
          className="sr-only"
          aria-label="Attach files"
          onChange={(e) => void onPick(e.target.files)}
        />
        <Button type="button" variant="secondary" size="sm" className="self-start" disabled={uploading} onClick={() => picker.current?.click()}>
          <Paperclip /> {uploading ? 'Uploading…' : 'Attach a file'}
        </Button>
        <p className="text-[12px] text-muted-foreground">The AI checker and your evaluators read PDF, PPTX, DOCX and text files. A link to a Drive folder cannot be read, so attach the file itself.</p>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Links (optional: repo, demo; the checker cannot open links)</legend>
        {links.map((l, i) => (
          <div key={i} className="flex gap-2">
            <Input
              type="url"
              aria-label={`Link ${i + 1}`}
              placeholder="https://"
              value={l.url}
              onChange={(e) => setLinks(links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove link ${i + 1}`}
              onClick={() => setLinks(links.length === 1 ? [{ url: '' }] : links.filter((_, j) => j !== i))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setLinks([...links, { url: '' }])}>
          <Plus /> Add another link
        </Button>
      </fieldset>
      {files.length === 0 && links.some((l) => l.url.trim()) && (
        <p className="rounded-md bg-warning-soft p-2.5 text-[13px] text-warning">
          Evaluators and the AI checker review attached files first. A link alone, such as a Drive folder, cannot be read, so attach your PDF or document too.
        </p>
      )}
      <FieldError message={error} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={save.isPending || uploading}>
          {save.isPending ? 'Saving…' : existing ? 'Update submission' : 'Submit'}
        </Button>
        {existing && <span className="text-xs text-muted-foreground">Last saved {formatDateTime(existing.updated_at)}</span>}
        {round.ends_at && <span className="text-xs text-muted-foreground">You can edit until {formatDateTime(round.ends_at)}</span>}
      </div>
    </form>
  )
}
