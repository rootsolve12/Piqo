import type { Profile } from '@/lib/database.types'

export type ProfileItem = { id: string; label: string; done: boolean }

/** How complete a student profile is, from the profile's own fields. Nothing here is estimated or invented. */
export function profileCompleteness(p: Pick<Profile, 'avatar_url' | 'headline' | 'bio' | 'skills' | 'college_id'> | null | undefined) {
  const items: ProfileItem[] = [
    { id: 'photo', label: 'Add a photo', done: Boolean(p?.avatar_url) },
    { id: 'headline', label: 'Write a headline', done: Boolean(p?.headline?.trim()) },
    { id: 'bio', label: 'Write an about section', done: Boolean(p?.bio?.trim()) },
    { id: 'skills', label: 'Add your skills', done: Boolean(p?.skills?.length) },
    { id: 'college', label: 'Choose your college', done: Boolean(p?.college_id) },
  ]
  const done = items.filter((i) => i.done).length
  return { items, done, total: items.length, percent: Math.round((done / items.length) * 100) }
}
