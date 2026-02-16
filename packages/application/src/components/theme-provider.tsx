// app/components/theme-provider.tsx

import {
    createContext,
    use,
    useState,
    useEffect,
    useLayoutEffect,
    type ReactNode,
  } from 'react'
  
  // ──────────────────────────────────────────────
  // Types
  // ──────────────────────────────────────────────
  
  export type UserTheme = 'light' | 'dark' | 'system'
  export type AppTheme = 'light' | 'dark'
  
  // ──────────────────────────────────────────────
  // Constants
  // ──────────────────────────────────────────────
  
  const STORAGE_KEY = 'ui-theme'
  
  // ──────────────────────────────────────────────
  // Helper functions (all guard against SSR)
  // ──────────────────────────────────────────────
  
  function getStoredTheme(): UserTheme {
    if (typeof window === 'undefined') return 'system'
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored && ['light', 'dark', 'system'].includes(stored)) {
        return stored as UserTheme
      }
      return 'system'
    } catch {
      return 'system'
    }
  }
  
  function getSystemTheme(): AppTheme {
    if (typeof window === 'undefined') return 'light'
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }
  
  function applyTheme(userTheme: UserTheme) {
    const root = document.documentElement
    root.classList.remove('light', 'dark', 'system')
    const resolved = userTheme === 'system' ? getSystemTheme() : userTheme
    root.classList.add(resolved)
    if (userTheme === 'system') root.classList.add('system')
  }
  
  // ──────────────────────────────────────────────
  // Inline script to prevent FOUC (Step 5)
  // Runs before React hydrates
  // ──────────────────────────────────────────────
  
  const themeScript: string = (() => {
    const themeFn = () => {
      try {
        const stored = localStorage.getItem('ui-theme') || 'system'
        const valid = ['light', 'dark', 'system'].includes(stored)
          ? stored
          : 'system'
        if (valid === 'system') {
          const sys = window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          document.documentElement.classList.add(sys, 'system')
        } else {
          document.documentElement.classList.add(valid)
        }
      } catch {
        const sys = window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        document.documentElement.classList.add(sys, 'system')
      }
    }
    return `(${themeFn.toString()})();`
  })()

  /** Inline theme script for root route; use in createRootRoute({ scripts: () => [{ children: THEME_SCRIPT }] }) to prevent FOUC */
  export const THEME_SCRIPT = themeScript
  
  // ──────────────────────────────────────────────
  // Context + Provider
  // ──────────────────────────────────────────────
  
  type ThemeCtx = {
    userTheme: UserTheme
    appTheme: AppTheme
    setTheme: (t: UserTheme) => void
  }
  
  const ThemeContext = createContext<ThemeCtx | undefined>(undefined)
  
  export function ThemeProvider({ children }: { children: ReactNode }) {
    // Use a fixed initial value so server and client render the same (avoids hydration mismatch).
    // The inline THEME_SCRIPT already set the correct class on <html> before paint.
    const [userTheme, setUserTheme] = useState<UserTheme>('system')

    // After mount, sync state from localStorage so the toggle reflects the real preference.
    useEffect(() => {
      setUserTheme(getStoredTheme())
    }, [])

    // Re-apply theme class after every commit (before paint). useLayoutEffect ensures we run
    // after React updates the DOM but before the browser paints, so the theme updates visibly.
    // useLayoutEffect(() => {
    //   applyTheme(userTheme)
    // }, [userTheme])

    // Listen for OS preference changes only when user chose 'system'
    useEffect(() => {
      if (userTheme !== 'system') return
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      const handler = () => applyTheme('system')
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    }, [userTheme])
  
    const appTheme: AppTheme =
      userTheme === 'system' ? getSystemTheme() : userTheme
  
    const setTheme = (next: UserTheme) => {
      setUserTheme(next)
      localStorage.setItem(STORAGE_KEY, next)
      applyTheme(next)
    }
  
    return (
      <ThemeContext.Provider value={{ userTheme, appTheme, setTheme }}>
        {children}
      </ThemeContext.Provider>
    )
  }
  
  // ──────────────────────────────────────────────
  // Hook for consuming the theme anywhere
  // ──────────────────────────────────────────────
  
  export const useTheme = () => {
    const ctx = use(ThemeContext)
    if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
    return ctx
  }