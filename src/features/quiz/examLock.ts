import { useCallback, useEffect, useState } from 'react'

export type ExamLock = {
  /** The student has pressed Start and the lock is on. */
  entered: boolean
  /** Entered, full screen is expected, and the page is not in full screen right now. */
  needsFullscreen: boolean
  /** Times the student left full screen. */
  exits: number
  /** Times the tab was hidden or lost focus to another window. */
  switches: number
  /** Shown briefly when Back was pressed and swallowed. */
  backBlocked: boolean
  enter: () => Promise<void>
  returnToFullscreen: () => Promise<void>
}

const canFullscreen = () => typeof document !== 'undefined' && typeof document.documentElement.requestFullscreen === 'function'

/**
 * Keeps a student inside a timed assessment: full screen, no Back button, no accidental reloads.
 * Browsers never allow a page to truly prevent leaving, so this blocks the easy exits
 * (Back, reload, closing, links) and counts the rest. The timer is always enforced by the server.
 */
export function useExamLock(active: boolean): ExamLock {
  const [entered, setEntered] = useState(false)
  const [inFull, setInFull] = useState(() => typeof document !== 'undefined' && Boolean(document.fullscreenElement))
  const [refused, setRefused] = useState(false)
  const [exits, setExits] = useState(0)
  const [switches, setSwitches] = useState(0)
  const [backBlocked, setBackBlocked] = useState(false)

  const requestFull = useCallback(async () => {
    if (!canFullscreen()) return
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      setRefused(false)
      // The change event can fire before the listener below exists, so read the state directly.
      setInFull(Boolean(document.fullscreenElement))
    } catch {
      setRefused(true)
    }
  }, [])

  const enter = useCallback(async () => {
    await requestFull()
    setEntered(true)
  }, [requestFull])

  const on = active && entered

  useEffect(() => {
    if (!on) return
    const onFull = () => {
      const now = Boolean(document.fullscreenElement)
      setInFull(now)
      if (!now) setExits((n) => n + 1)
    }
    const onHidden = () => {
      if (document.visibilityState === 'hidden') setSwitches((n) => n + 1)
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    const hold = () => {
      history.pushState(null, '', location.href)
      setBackBlocked(true)
      clearTimeout(timer)
      timer = setTimeout(() => setBackBlocked(false), 3000)
    }
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    const stop = (e: Event) => e.preventDefault()

    history.pushState(null, '', location.href)
    document.addEventListener('fullscreenchange', onFull)
    document.addEventListener('visibilitychange', onHidden)
    document.addEventListener('contextmenu', stop)
    document.addEventListener('copy', stop)
    document.addEventListener('cut', stop)
    window.addEventListener('popstate', hold)
    window.addEventListener('beforeunload', leave)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('fullscreenchange', onFull)
      document.removeEventListener('visibilitychange', onHidden)
      document.removeEventListener('contextmenu', stop)
      document.removeEventListener('copy', stop)
      document.removeEventListener('cut', stop)
      window.removeEventListener('popstate', hold)
      window.removeEventListener('beforeunload', leave)
    }
  }, [on])

  // Leave full screen as soon as the assessment ends (or the page closes).
  useEffect(() => {
    if (active) return
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
  }, [active])
  useEffect(
    () => () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    },
    [],
  )

  return {
    entered,
    needsFullscreen: on && canFullscreen() && !refused && !inFull,
    exits,
    switches,
    backBlocked,
    enter,
    returnToFullscreen: requestFull,
  }
}
