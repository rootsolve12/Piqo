import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/Logo'

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div data-shell="student" className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5">
        <Link to="/">
          <Logo />
        </Link>
        <Link to="/sign-in" className="text-sm font-medium text-primary hover:underline">
          Sign in
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p
          role="note"
          className="mt-3 rounded-[var(--radius-card)] border border-border bg-warning-soft px-3 py-2 text-sm"
        >
          Draft text. It has not been reviewed by a lawyer and must be replaced before launch.
        </p>
        <div className="mt-6 space-y-6 text-sm leading-relaxed text-muted-foreground">{children}</div>
      </main>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-1 text-base font-semibold text-foreground">{title}</h2>
      <p>{children}</p>
    </section>
  )
}

export function Terms() {
  return (
    <LegalPage title="Terms of use">
      <Section title="Using Orin">
        Orin lets colleges and universities host events and lets students take part in them. You must give accurate
        details and keep your sign-in private.
      </Section>
      <Section title="Your work">
        You keep ownership of what you submit. You allow the organizers and judges of an event to view it so they can
        run and score that event.
      </Section>
      <Section title="Conduct">
        Do not cheat, copy others’ work, or harass anyone. Organizers and college administrators may remove content or
        accounts that break these rules.
      </Section>
      <Section title="Certificates">
        Certificates can be verified with their code. A certificate may be revoked if it was issued in error or
        obtained unfairly.
      </Section>
    </LegalPage>
  )
}

export function Privacy() {
  return (
    <LegalPage title="Privacy policy">
      <Section title="What we collect">
        Your name, email, college, and what you submit to events, including scores and feedback you receive.
      </Section>
      <Section title="Who sees it">
        Your college administrators, the organizers of events you join, and judges assigned to those events. Judges
        see entries without your name. Your public portfolio shows only what you choose to share.
      </Section>
      <Section title="Your choices">
        You can edit your profile and portfolio visibility at any time. Contact support from Help &amp; support to ask
        for your data to be corrected or deleted.
      </Section>
    </LegalPage>
  )
}
