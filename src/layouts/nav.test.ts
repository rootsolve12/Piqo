import { House as Home } from '@phosphor-icons/react'
import { activeItem } from './nav'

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
