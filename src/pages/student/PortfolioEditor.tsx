import { X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { PortfolioView } from '@/features/profile/PortfolioView'
import { usePublicPortfolio, useSavePortfolioSettings, useUpdateProfile } from '@/features/profile/api'
import { THEMES, VISIBILITY_LABEL } from '@/features/profile/portfolio'
import { usePageCrumb } from '@/layouts/crumbs'
import type { PortfolioTheme, PortfolioVisibility, PublicPortfolio } from '@/lib/database.types'
import { cn } from '@/lib/utils'

type Draft = {
  headline: string
  bio: string
  skills: string[]
  theme: PortfolioTheme
  visibility: PortfolioVisibility
  show_events: boolean
  show_skills: boolean
  show_certificates: boolean
}

const fromPortfolio = (p: PublicPortfolio, profileSkills: string[]): Draft => ({
  headline: p.headline ?? '',
  bio: p.bio ?? '',
  // The portfolio hides skills when that section is off, so start from the profile itself.
  skills: profileSkills,
  theme: p.settings.theme,
  visibility: p.settings.visibility,
  show_events: p.settings.show_events,
  show_skills: p.settings.show_skills,
  show_certificates: p.settings.show_certificates,
})

const SECTIONS = [
  { key: 'show_events', label: 'Featured work and event history' },
  { key: 'show_skills', label: 'Skills' },
  { key: 'show_certificates', label: 'Certificates' },
] as const

/** Portfolio editor with live preview (atlas STU-51W). */
export function PortfolioEditor() {
  usePageCrumb('Edit')
  const { session, profile } = useAuth()
  const portfolio = usePublicPortfolio(session?.user.id)
  if (portfolio.isPending || !profile) return <Skeleton className="h-[640px] w-full" />
  if (!portfolio.data) return null
  return <Editor initial={fromPortfolio(portfolio.data, profile.skills)} data={portfolio.data} />
}

function Editor({ initial, data }: { initial: Draft; data: PublicPortfolio }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState(initial)
  const [skill, setSkill] = useState('')
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop')
  const updateProfile = useUpdateProfile()
  const saveSettings = useSavePortfolioSettings()
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const saving = updateProfile.isPending || saveSettings.isPending
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }))

  const addSkill = () => {
    const s = skill.trim()
    if (s && !draft.skills.includes(s) && draft.skills.length < 20) set('skills', [...draft.skills, s])
    setSkill('')
  }

  const save = async () => {
    await Promise.all([
      updateProfile.mutateAsync({ headline: draft.headline.trim() || null, bio: draft.bio.trim() || null, skills: draft.skills }),
      saveSettings.mutateAsync({
        theme: draft.theme,
        visibility: draft.visibility,
        show_events: draft.show_events,
        show_skills: draft.show_skills,
        show_certificates: draft.show_certificates,
      }),
    ])
    navigate('/portfolio')
  }

  const preview: PublicPortfolio = {
    ...data,
    headline: draft.headline || null,
    bio: draft.bio || null,
    skills: draft.show_skills ? draft.skills : [],
    stats: { ...data.stats, skills: draft.skills.length },
    settings: { ...data.settings, ...draft },
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[420px_1fr]">
      <form
        className="grid content-start gap-6 rounded-[var(--radius-card)] border border-border bg-surface p-6"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Edit portfolio</h1>
          <span className="text-[13px] text-text-2">{dirty ? 'Unsaved changes' : 'Saved'}</span>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="headline">Headline</Label>
          <Input id="headline" maxLength={160} value={draft.headline} onChange={(e) => set('headline', e.target.value)} placeholder="e.g. ML engineer building climate tools" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="bio">About</Label>
          <Textarea id="bio" rows={4} maxLength={2000} value={draft.bio} onChange={(e) => set('bio', e.target.value)} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="skill">Skills</Label>
          {draft.skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {draft.skills.map((s) => (
                <span key={s} className="flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary-text">
                  {s}
                  <button type="button" aria-label={`Remove ${s}`} onClick={() => set('skills', draft.skills.filter((x) => x !== s))}>
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <Input
              id="skill"
              value={skill}
              placeholder="Add a skill and press Enter"
              onChange={(e) => setSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addSkill()
                }
              }}
            />
            <Button type="button" variant="secondary" onClick={addSkill}>
              Add
            </Button>
          </div>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Sections</legend>
          {SECTIONS.map((s) => (
            <label key={s.key} className="flex items-center justify-between rounded-lg border border-border px-3.5 py-3 text-sm">
              {s.label}
              <Switch checked={draft[s.key]} onCheckedChange={(c) => set(s.key, c)} />
            </label>
          ))}
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Theme</legend>
          <div className="flex gap-3">
            {(Object.keys(THEMES) as PortfolioTheme[]).map((t) => (
              <button
                key={t}
                type="button"
                aria-label={THEMES[t].label}
                aria-pressed={draft.theme === t}
                onClick={() => set('theme', t)}
                className={cn('size-9 rounded-full ring-offset-2 ring-offset-surface outline-none focus-visible:ring-2 focus-visible:ring-ring', draft.theme === t && 'ring-2 ring-primary')}
                style={{ background: THEMES[t].swatch }}
              />
            ))}
          </div>
        </fieldset>

        <div className="grid gap-2">
          <span className="text-sm font-medium">Visibility</span>
          <Segmented
            label="Visibility"
            value={draft.visibility}
            onChange={(v) => set('visibility', v)}
            options={(Object.keys(VISIBILITY_LABEL) as PortfolioVisibility[]).map((v) => ({ value: v, label: VISIBILITY_LABEL[v].label }))}
          />
          <p className="text-xs text-text-2">{VISIBILITY_LABEL[draft.visibility].help}</p>
        </div>

        <div className="flex gap-2">
          <Button type="submit" disabled={!dirty || saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate('/portfolio')}>
            Cancel
          </Button>
        </div>
      </form>

      <div className="grid content-start gap-4 rounded-[var(--radius-card)] bg-surface-3 p-5 lg:sticky lg:top-20">
        <div className="flex items-center justify-between">
          <span className="text-sm text-text-2">Live preview</span>
          <Segmented
            label="Preview size"
            value={device}
            onChange={setDevice}
            options={[
              { value: 'desktop', label: 'Desktop' },
              { value: 'phone', label: 'Phone' },
            ]}
          />
        </div>
        <div className={cn('pointer-events-none mx-auto w-full', device === 'phone' && 'max-w-[390px]')} aria-hidden>
          <PortfolioView data={preview} compact />
        </div>
      </div>
    </div>
  )
}
