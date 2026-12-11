import { useEffect, useRef, type ElementType, type ReactNode } from 'react'

/** Fades and rises a section into view once. Uses IntersectionObserver, never a scroll listener. */
export function Reveal({ children, className = '', as: Tag = 'div' }: { children: ReactNode; className?: string; as?: ElementType }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-in')
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add('is-in')
          io.disconnect()
        }
      },
      { threshold: 0.12 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <Tag ref={ref} className={`reveal ${className}`}>
      {children}
    </Tag>
  )
}

/** Large type where each word goes from muted to full colour as it crosses a trigger line. */
export function WordReveal({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const words = Array.from(root.querySelectorAll<HTMLElement>('.word'))
    if (typeof IntersectionObserver === 'undefined') {
      words.forEach((w) => w.classList.add('on'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Words already scrolled past (above the viewport) count as read.
          if (e.isIntersecting || e.boundingClientRect.top < 0) {
            ;(e.target as HTMLElement).classList.add('on')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -35% 0px', threshold: 0 },
    )
    words.forEach((w) => io.observe(w))
    return () => io.disconnect()
  }, [text])
  return (
    <p ref={ref} className={className}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="word">
          {w}{' '}
        </span>
      ))}
    </p>
  )
}
