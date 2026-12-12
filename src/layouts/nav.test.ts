import { House as Home } from '@phosphor-icons/react'
import { activeItem, sectionOpen } from './nav'

describe('activeItem', () => {
  const sections = [
    {
      items: [
        { to: '/organizer', label: 'Command Centre', icon: Home, end: true },
        { to: '/organizer/events/new', label: 'Create event', icon: Home },
        { to: '/explore', label: 'Radar', icon: Home },
      ],
    },
  ]
  it('picks the longest matching path and respects end', () => {
    expect(activeItem(sections, '/organizer')?.label).toBe('Command Centre')
    expect(activeItem(sections, '/organizer/events/new')?.label).toBe('Create event')
    expect(activeItem(sections, '/organizer/events/123')).toBeUndefined()
    expect(activeItem(sections, '/explore/x')?.label).toBe('Radar')
  })
})

describe('sectionOpen', () => {
  const folded = { title: 'My work', collapsed: true, items: [{ to: '/teams', label: 'Teams', icon: {} as never }] }
  it('keeps plain sections open', () => {
    expect(sectionOpen({ items: folded.items }, '/home', false)).toBe(true)
  })
  it('folds a collapsed section until asked, or until the page is inside it', () => {
    expect(sectionOpen(folded, '/home', false)).toBe(false)
    expect(sectionOpen(folded, '/home', true)).toBe(true)
    expect(sectionOpen(folded, '/teams/abc', false)).toBe(true)
  })
})
