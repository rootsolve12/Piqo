import { ArrowRight, CalendarCheck2, Layers, ShieldCheck, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'

const YEAR = new Date().getFullYear()

const features = [
  {
    icon: CalendarCheck2,
    title: 'Every event in one place',
    body: 'Hackathons, fests, workshops and competitions from every club and department, easy to find.',
  },
  {
    icon: Layers,
    title: 'Round by round',
    body: 'Organizers define their own rounds. Students always know what is due next and where they stand.',
  },
  {
    icon: Trophy,
    title: 'Results and certificates',
    body: 'Shortlists, winners and certificates land on each student’s portfolio automatically.',
  },
  {
    icon: ShieldCheck,
    title: 'Run by your college',
    body: 'College admins approve organizers and events, with a full audit trail of every decision.',
  },
]

export function Landing() {
  return (
    <div data-shell="student" className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link to="/sign-in">Sign in</Link>
          </Button>
          <Button asChild>
            <Link to="/sign-up">Get started</Link>
          </Button>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 text-center sm:px-6 sm:pt-20">
          <p className="mx-auto mb-4 w-fit rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
            For universities and colleges
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
            Host your college’s events in one place, and run every round to the finish.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Orin takes an event from draft to approval, registration, rounds, shortlists, results and certificates,
            for organizers, students and college admins alike.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" asChild>
              <Link to="/sign-up">
                Create your account <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/sign-in">I already have one</Link>
            </Button>
          </div>
        </section>

        <section aria-label="Features" className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {features.map((f) => (
            <article key={f.title} className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-sm">
              <span className="mb-3 flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <f.icon className="size-5" aria-hidden />
              </span>
              <h2 className="font-semibold">{f.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
            </article>
          ))}
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © {YEAR} Orin ·{' '}
        <Link to="/terms" className="hover:underline">Terms</Link> ·{' '}
        <Link to="/privacy" className="hover:underline">Privacy</Link> ·{' '}
        <Link to="/cookies" className="hover:underline">Cookies</Link> ·{' '}
        <Link to="/refunds" className="hover:underline">Refunds</Link> ·{' '}
        <Link to="/contact" className="hover:underline">Contact</Link>
      </footer>
    </div>
  )
}
