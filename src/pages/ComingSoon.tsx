import { Hammer } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'

/** Placeholder for pages planned in later phases, so navigation is complete from day one. */
export function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState icon={Hammer} title={`${title} is on its way. This page is being built next.`} />
    </>
  )
}
