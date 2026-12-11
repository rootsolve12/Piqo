import { createContext, useContext, useEffect } from 'react'

/** Lets the page header tell the top bar its title, for routes that are not in the sidebar. */
export const CrumbContext = createContext<((title: string | null) => void) | null>(null)

export function usePageCrumb(title: string) {
  const set = useContext(CrumbContext)
  useEffect(() => {
    set?.(title)
    return () => set?.(null)
  }, [set, title])
}
