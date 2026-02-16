// app/components/theme-toggle.tsx

import { useTheme, type UserTheme } from './theme-provider'

export function ThemeToggle() {
  const { userTheme, setTheme } = useTheme()
  const themes: UserTheme[] = ['light', 'dark']
  const next = themes[(themes.indexOf(userTheme) + 1) % themes.length]

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
      className="rounded-lg p-2 hover:bg-muted transition-colors"
    >
      {/* CSS-driven icons — no flicker because .dark is set before paint */}
      <span className="dark:hidden">☀️</span>
      <span className="hidden dark:inline">🌙</span>
    </button>
  )
}