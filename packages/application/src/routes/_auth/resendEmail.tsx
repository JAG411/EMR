import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { signIn } from '../../auth'

export const Route = createFileRoute('/_auth/resendEmail')({
  component: ResendEmailPage,
})

const COOLDOWN_SECONDS = 60

function ResendEmailPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [sentEmail, setSentEmail] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldownRemaining, setCooldownRemaining] = useState(0)

  useEffect(() => {
    if (cooldownRemaining > 0) {
      const timer = setTimeout(() => {
        setCooldownRemaining(cooldownRemaining - 1)
      }, 1000)
      return () => clearTimeout(timer)
    }
  }, [cooldownRemaining])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)

    try {
      const result = await signIn.magicLink({
        email: formData.get('email') as string,
        callbackURL: "/dashboard",
      })

      if (result.error) {
        setError(result.error.message ?? null)
      } else {
        setSentEmail(true)
        setCooldownRemaining(COOLDOWN_SECONDS)
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900">
      <div className="w-full max-w-md space-y-6 p-8">
        {!sentEmail ? (
          <>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-white">Resend Magic Link</h1>
              <p className="text-sm text-gray-400">
                Enter your email address and we'll send you a new magic link to sign in.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded bg-red-900/50 border border-red-500 p-3">
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              <input
                name="email"
                type="email"
                placeholder="Enter your email"
                required
                className="w-full rounded bg-gray-800 px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <button
                type="submit"
                disabled={isLoading || cooldownRemaining > 0}
                className="w-full rounded bg-blue-600 px-4 py-2 text-white font-medium hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading 
                  ? 'Sending...' 
                  : cooldownRemaining > 0 
                    ? `Wait ${cooldownRemaining}s` 
                    : 'Send Magic Link'
                }
              </button>
            </form>

            <div className="text-center">
              <Link to="/loginPin" className="text-sm text-blue-400 hover:text-blue-300">
                ← Back to sign in
              </Link>
            </div>
          </>
        ) : (
          <div className="space-y-4 text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-green-900/50 border-2 border-green-500 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>

            <h1 className="text-2xl font-bold text-white">Check Your Email</h1>
            
            <p className="text-sm text-gray-400">
              Click the link in the email to sign in. The link will expire in 15 minutes.
            </p>

            <div className="pt-4 space-y-3">
              <p className="text-sm text-gray-500">Didn't receive the email?</p>
              <button
                onClick={() => {
                  setSentEmail(false)
                  setError(null)
                }}
                disabled={cooldownRemaining > 0}
                className="text-blue-400 hover:text-blue-300 text-sm font-medium disabled:text-gray-500 disabled:cursor-not-allowed"
              >
                {cooldownRemaining > 0 
                  ? `Try again in ${cooldownRemaining}s` 
                  : 'Try again'
                }
              </button>
            </div>

            <div className="pt-4 border-t border-gray-700">
              <Link to="/login" className="text-sm text-gray-400 hover:text-gray-300">
                ← Back to sign in
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}