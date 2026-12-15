export type Entry = { id: string; roundId: string; text: string; links: string[] }
export type Pair = { a: string; b: string; roundId: string; score: number; level: 'very_high' | 'high' | 'some'; samples: string[]; sharedLinks: string[] }

const SHINGLE = 5
const MIN_WORDS = 40

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[`*_#>~[\]()|]/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)

export function shingles(text: string): Set<string> {
  const w = words(text)
  const out = new Set<string>()
  for (let i = 0; i + SHINGLE <= w.length; i++) out.add(w.slice(i, i + SHINGLE).join(' '))
  return out
}

/** The same page, whatever the protocol, www, trailing slash or query. A bare site name is not evidence. */
export function normalizeLink(url: string): string | null {
  const u = url.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, '')
  return u.includes('/') ? u : null
}

export const levelOf = (score: number): Pair['level'] | null => (score >= 0.6 ? 'very_high' : score >= 0.35 ? 'high' : score >= 0.2 ? 'some' : null)

/**
 * Compare written entries inside one round. Score = share of the shorter entry's five-word phrases that also
 * appear in the other, so copying part of a long entry still shows. Text taken from the round brief, and phrases
 * most entries share (templates), are ignored. This finds copying between entries, not copying from the web.
 */
export function findSimilar(entries: Entry[], briefByRound: Record<string, string> = {}): Pair[] {
  const pairs: Pair[] = []
  const rounds = [...new Set(entries.map((e) => e.roundId))]
  for (const roundId of rounds) {
    const group = entries.filter((e) => e.roundId === roundId)
    const brief = shingles(briefByRound[roundId] ?? '')
    const sets = new Map(group.map((e) => [e.id, words(e.text).length >= MIN_WORDS ? shingles(e.text) : new Set<string>()]))
    // Phrases in many entries are template text, not copying.
    const common = new Set<string>()
    if (group.length >= 6) {
      const seen = new Map<string, number>()
      for (const s of sets.values()) for (const sh of s) seen.set(sh, (seen.get(sh) ?? 0) + 1)
      for (const [sh, n] of seen) if (n > group.length * 0.4) common.add(sh)
    }
    const keep = (s: Set<string>) => new Set([...s].filter((x) => !brief.has(x) && !common.has(x)))
    const kept = new Map([...sets].map(([id, s]) => [id, keep(s)]))
    const links = new Map(group.map((e) => [e.id, new Set(e.links.map(normalizeLink).filter((l): l is string => Boolean(l)))]))
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const A = kept.get(group[i].id)!
        const B = kept.get(group[j].id)!
        let score = 0
        const samples: string[] = []
        if (A.size && B.size) {
          const [small, large] = A.size <= B.size ? [A, B] : [B, A]
          let hit = 0
          for (const sh of small) {
            if (!large.has(sh)) continue
            hit++
            if (samples.length < 3) samples.push(sh)
          }
          score = hit / small.size
        }
        const sharedLinks = [...links.get(group[i].id)!].filter((l) => links.get(group[j].id)!.has(l))
        const level = levelOf(score) ?? (sharedLinks.length ? 'high' : null)
        if (level) pairs.push({ a: group[i].id, b: group[j].id, roundId, score, level, samples, sharedLinks })
      }
    }
  }
  return pairs.sort((x, y) => y.score - x.score)
}
