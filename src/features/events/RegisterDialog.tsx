import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { FieldError, Input, Label } from '@/components/ui/input'
import type { OrinEvent } from '@/lib/database.types'
import { cn } from '@/lib/utils'
import { useRegister } from './api'
import { teamLabel } from './registration'

type Mode = 'solo' | 'new-team' | 'join-team'

export function RegisterDialog({
  event,
  open,
  onOpenChange,
}: {
  event: OrinEvent
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const allowsSolo = event.team_min <= 1
  const allowsTeams = event.team_max > 1
  const [mode, setMode] = useState<Mode>(allowsSolo ? 'solo' : 'new-team')
  const [teamName, setTeamName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const register = useRegister(event.id)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(undefined)
    if (mode === 'new-team' && teamName.trim().length < 1) return setError('Give your team a name')
    if (mode === 'join-team' && code.trim().length < 4) return setError('Enter the code your team leader shared')
    try {
      await register.mutateAsync(
        mode === 'solo'
          ? { kind: 'solo' }
          : mode === 'new-team'
            ? { kind: 'new-team', teamName: teamName.trim() }
            : { kind: 'join-team', code: code.trim() },
      )
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  const options: { value: Mode; label: string; hint: string }[] = [
    ...(allowsSolo ? [{ value: 'solo' as const, label: 'Just me', hint: allowsTeams ? 'Register on your own' : 'Individual event' }] : []),
    ...(allowsTeams
      ? [
          { value: 'new-team' as const, label: 'Create a team', hint: 'You’ll get a code to share' },
          { value: 'join-team' as const, label: 'Join a team', hint: 'Use your leader’s code' },
        ]
      : []),
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={`Register for ${event.title}`} description={teamLabel(event)}>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {options.length > 1 && (
            <fieldset className="grid gap-2 sm:grid-cols-3">
              <legend className="sr-only">How are you taking part?</legend>
              {options.map((o) => (
                <label
                  key={o.value}
                  className={cn(
                    'flex cursor-pointer flex-col gap-0.5 rounded-lg border border-border p-3 text-sm hover:bg-surface-muted',
                    mode === o.value && 'border-primary bg-primary-soft',
                  )}
                >
                  <input
                    type="radio"
                    name="mode"
                    value={o.value}
                    checked={mode === o.value}
                    onChange={() => {
                      setMode(o.value)
                      setError(undefined)
                    }}
                    className="sr-only"
                  />
                  <span className="font-medium">{o.label}</span>
                  <span className="text-xs text-muted-foreground">{o.hint}</span>
                </label>
              ))}
            </fieldset>
          )}

          {mode === 'new-team' && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="teamName">Team name</Label>
              <Input id="teamName" maxLength={80} value={teamName} onChange={(e) => setTeamName(e.target.value)} />
            </div>
          )}
          {mode === 'join-team' && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="code">Team code</Label>
              <Input
                id="code"
                autoComplete="off"
                className="font-mono uppercase tracking-widest"
                maxLength={12}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
          )}
          {mode === 'solo' && (
            <p className="text-sm text-muted-foreground">
              The organizers will review your registration. We’ll notify you when it’s approved.
            </p>
          )}

          <FieldError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={register.isPending}>
              {register.isPending ? 'Registering…' : 'Register'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
