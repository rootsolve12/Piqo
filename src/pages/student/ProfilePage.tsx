import { zodResolver } from '@hookform/resolvers/zod'
import imageCompression from 'browser-image-compression'
import { Camera, UserX, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useParams } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { useAuth } from '@/auth/useAuth'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FieldError, Input, Label, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useColleges } from '@/features/events/api'
import { uploadAvatar, useProfile, useUpdateProfile } from '@/features/profile/api'
import { Avatar } from '@/features/profile/Avatar'
import { Portfolio } from '@/features/profile/Portfolio'
import { ROLE_LABEL } from '@/lib/roles'

const schema = z.object({
  full_name: z.string().trim().min(2, 'Enter your name').max(120),
  headline: z.string().trim().max(160),
  bio: z.string().trim().max(2000),
})
type Values = z.infer<typeof schema>

function EditProfile() {
  const { profile, session } = useAuth()
  const update = useUpdateProfile()
  const [skills, setSkills] = useState<string[]>(profile?.skills ?? [])
  const [skillInput, setSkillInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { full_name: profile?.full_name ?? '', headline: profile?.headline ?? '', bio: profile?.bio ?? '' },
  })

  async function onAvatar(file: File | undefined) {
    if (!file || !session) return
    setUploading(true)
    try {
      // Large phone photos are the usual reason uploads hang, so shrink first.
      const small = await imageCompression(file, { maxSizeMB: 0.4, maxWidthOrHeight: 512, useWebWorker: true })
      const url = await uploadAvatar(session.user.id, small)
      update.mutate({ avatar_url: url })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  function addSkill() {
    const s = skillInput.trim()
    if (s && !skills.includes(s) && skills.length < 20) setSkills([...skills, s])
    setSkillInput('')
  }

  return (
    <Card className="p-6">
      <form
        onSubmit={handleSubmit((v) =>
          update.mutate({ full_name: v.full_name, headline: v.headline || null, bio: v.bio || null, skills }),
        )}
        className="flex flex-col gap-5"
        noValidate
      >
        <div className="flex items-center gap-4">
          <Avatar name={profile?.full_name ?? ''} url={profile?.avatar_url} className="size-16 text-xl" />
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => void onAvatar(e.target.files?.[0])}
          />
          <Button type="button" variant="secondary" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
            <Camera /> {uploading ? 'Uploading…' : 'Change photo'}
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="full_name">Name</Label>
            <Input id="full_name" aria-invalid={!!errors.full_name} {...register('full_name')} />
            <FieldError message={errors.full_name?.message} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="headline">Headline</Label>
            <Input id="headline" placeholder="e.g. CSE ’27 · Loves hackathons" {...register('headline')} />
            <FieldError message={errors.headline?.message} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="bio">About you</Label>
          <Textarea id="bio" rows={4} {...register('bio')} />
          <FieldError message={errors.bio?.message} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="skill">Skills</Label>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span key={s} className="flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
                {s}
                <button type="button" aria-label={`Remove ${s}`} onClick={() => setSkills(skills.filter((x) => x !== s))}>
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              id="skill"
              placeholder="Add a skill and press Enter"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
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
        <Button type="submit" className="self-start" disabled={update.isPending}>
          {update.isPending ? 'Saving…' : 'Save profile'}
        </Button>
      </form>
    </Card>
  )
}

export function ProfilePage() {
  const { userId: paramId } = useParams()
  const { session } = useAuth()
  const userId = paramId ?? session?.user.id
  const isSelf = userId === session?.user.id
  const profile = useProfile(userId)
  const colleges = useColleges()

  if (profile.isPending) return <Skeleton className="h-64 w-full" />
  if (!profile.data || !userId) return <EmptyState icon={UserX} title="We couldn’t find that person." />
  const p = profile.data
  const college = p.college_id ? colleges.data?.get(p.college_id)?.name : undefined

  return (
    <>
      <PageHeader title={isSelf ? 'Your profile' : p.full_name} description={isSelf ? 'This is how others see you on Orin.' : undefined} />
      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <Avatar name={p.full_name} url={p.avatar_url} className="size-20 text-2xl" />
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{p.full_name || 'Orin member'}</h2>
          {p.headline && <p className="text-muted-foreground">{p.headline}</p>}
          <p className="text-sm text-muted-foreground">
            {ROLE_LABEL[p.role]}
            {college ? ` · ${college}` : ''}
          </p>
          {p.skills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {p.skills.map((s) => (
                <span key={s} className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs">
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      </Card>
      {p.bio && !isSelf && <p className="text-sm whitespace-pre-line">{p.bio}</p>}
      {isSelf && <EditProfile />}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Portfolio</h2>
        <Portfolio userId={userId} isSelf={isSelf} />
      </section>
    </>
  )
}
