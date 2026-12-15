export type Scored = { id: string; name: string; score: number }

/** Who goes through: a pass mark, a top-N limit, or both. Entries must be sorted best first. */
export function selectAdvancing(entries: Scored[], pass: number | null, top: number | null): Scored[] {
  if (pass === null && top === null) return []
  return entries.filter((e, i) => (pass === null || e.score >= pass) && (top === null || i < top))
}

