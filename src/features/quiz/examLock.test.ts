import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useExamLock } from './examLock'

let full: Element | null = null
beforeEach(() => {
  full = null
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => full })
  document.documentElement.requestFullscreen = vi.fn(async () => {
    full = document.documentElement
    document.dispatchEvent(new Event('fullscreenchange'))
  })
  document.exitFullscreen = vi.fn(async () => {
    full = null
    document.dispatchEvent(new Event('fullscreenchange'))
  })
})
afterEach(() => vi.restoreAllMocks())

describe('useExamLock', () => {
  it('does nothing until the student presses start', () => {
    const { result } = renderHook(() => useExamLock(true))
    expect(result.current.entered).toBe(false)
    expect(result.current.needsFullscreen).toBe(false)
  })

  it('goes full screen on enter and asks to return after the student leaves it', async () => {
    const { result } = renderHook(() => useExamLock(true))
    await act(() => result.current.enter())
    expect(result.current.entered).toBe(true)
    expect(result.current.needsFullscreen).toBe(false)
    act(() => {
      full = null
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    expect(result.current.needsFullscreen).toBe(true)
    expect(result.current.exits).toBe(1)
    await act(() => result.current.returnToFullscreen())
    expect(result.current.needsFullscreen).toBe(false)
  })

  it('swallows the Back button while active', async () => {
    const { result } = renderHook(() => useExamLock(true))
    await act(() => result.current.enter())
    const push = vi.spyOn(history, 'pushState')
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(push).toHaveBeenCalled()
    expect(result.current.backBlocked).toBe(true)
  })

  it('leaves full screen once the assessment ends', async () => {
    const { result, rerender } = renderHook(({ a }) => useExamLock(a), { initialProps: { a: true } })
    await act(() => result.current.enter())
    rerender({ a: false })
    expect(document.exitFullscreen).toHaveBeenCalled()
  })

  it('does not trap anyone when the browser refuses full screen', async () => {
    document.documentElement.requestFullscreen = vi.fn(async () => {
      throw new Error('denied')
    })
    const { result } = renderHook(() => useExamLock(true))
    await act(() => result.current.enter())
    expect(result.current.entered).toBe(true)
    expect(result.current.needsFullscreen).toBe(false)
  })
})
