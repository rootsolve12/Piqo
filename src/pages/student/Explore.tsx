import { Search, SearchX } from 'lucide-react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { useExploreEvents, type ExploreFilters } from '@/features/events/api'
import { EVENT_CATEGORIES } from '@/features/events/categories'
import { EventGrid } from '@/features/events/EventGrid'
import { MODE_LABEL } from '@/features/events/registration'
import type { EventMode } from '@/lib/database.types'

function readFilters(params: URLSearchParams): ExploreFilters {
  const when = params.get('when')
  return {
    search: params.get('q') ?? '',
    category: params.get('category') ?? '',
    mode: (params.get('mode') as EventMode | null) ?? '',
    when: when === 'past' || when === 'all' ? when : 'upcoming',
  }
}

export function Explore() {
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params)
  const [search, setSearch] = useState(filters.search)

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const events = useExploreEvents(filters)
  const hasFilters = Boolean(filters.search || filters.category || filters.mode || filters.when !== 'upcoming')

  return (
    <>
      <PageHeader title="Explore events" description="Hackathons, fests, workshops and more from colleges on Orin." />
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Search events"
            placeholder="Search by event name"
            className="pl-9"
            value={search}
            onChange={(e) => {
              const value = e.target.value
              setSearch(value)
              clearTimeout(timer.current)
              timer.current = setTimeout(() => update('q', value), 300)
            }}
          />
        </div>
        <div className="grid grid-cols-3 gap-2 md:flex">
          <Select aria-label="Category" value={filters.category} onChange={(e) => update('category', e.target.value)}>
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select aria-label="Mode" value={filters.mode} onChange={(e) => update('mode', e.target.value)}>
            <option value="">Any mode</option>
            {(Object.keys(MODE_LABEL) as EventMode[]).map((m) => (
              <option key={m} value={m}>
                {MODE_LABEL[m]}
              </option>
            ))}
          </Select>
          <Select
            aria-label="When"
            value={filters.when}
            onChange={(e) => update('when', e.target.value === 'upcoming' ? '' : e.target.value)}
          >
            <option value="upcoming">Upcoming</option>
            <option value="past">Past</option>
            <option value="all">All dates</option>
          </Select>
        </div>
      </div>
      {events.isError ? (
        <p role="alert" className="text-sm text-danger">
          Couldn’t load events: {events.error.message}
        </p>
      ) : (
        <EventGrid
          events={events.data}
          empty={{
            icon: SearchX,
            title: hasFilters ? 'No events match these filters.' : 'No events yet. Check back soon.',
            action: hasFilters ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setParams({}, { replace: true })
                }}
              >
                Clear filters
              </Button>
            ) : undefined,
          }}
        />
      )}
    </>
  )
}
