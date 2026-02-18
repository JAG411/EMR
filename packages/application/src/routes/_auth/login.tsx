import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { signIn } from '../../auth'

export const Route = createFileRoute('/_auth/login')({
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [role, setRole] = useState<'parent' | 'staff'>('parent')
  const [isLoading, setIsLoading] = useState(false)
  const [sentEmail, setSentEmail] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)
    const formData = new FormData(e.currentTarget)

    try {
      if (role === 'staff') {
        const result = await signIn.magicLink({
          email: formData.get('email') as string,
          callbackURL: "/dashboard",
        }, {
          onError: (err) => {
            console.error('Error during magic link sign-in:', err)
            setError(err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.')
          },
          onSuccess: () => {
            setSentEmail(true)
          }
        })
      } else {
        const result = await signIn.email({ 
          email: formData.get('email') as string,
          password: formData.get('password') as string,
        })

        if (result.error) {
          setError(result.error.message ?? null)
        } else {
          navigate({ to: '/dashboard' })
        }
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setIsLoading(false)
    }

    // const result = await signIn.email({
    //   email: formData.get('email') as string,
    //   password: formData.get('password') as string,
    // })

    // if (result.error) {
    //   setError(result.error.message)
    // } else {
    //   navigate({ to: '/' })
    // }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 p-8">
        <h1 className="text-2xl font-bold text-white">Sign In</h1>

        {/* Role selector */}
        <div className="flex gap-2 rounded bg-gray-800 p-1">
          <button
            type="button"
            onClick={() => setRole('parent')}
            className={`flex-1 rounded px-4 py-2 text-sm font-medium transition-colors ${
              role === 'parent'
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Parent
          </button>
          <button
            type="button"
            onClick={() => setRole('staff')}
            className={`flex-1 rounded px-4 py-2 text-sm font-medium transition-colors ${
              role === 'staff'
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Staff
          </button>
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <input
          name="email"
          type="email"
          placeholder="Email"
          required
          className="w-full rounded bg-gray-800 px-4 py-2 text-white"
        />
        {role === 'parent' && (
          // <PinInput />
          (<input
            name="password"
            type="password"
            placeholder="Password"
            required
            className="w-full rounded bg-gray-800 px-4 py-2 text-white"
          />)
        )}
        {role === 'staff' && sentEmail ? (
          <button
            type="submit"
            className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            onClick={() => navigate({ to: '/resendEmail' })}
          >
            Resend Email
          </button>
        ) : (
          <button
            type="submit"
            className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            {isLoading ? 'Please wait...' : role === 'staff' && sentEmail ? 'Resend Email' : role === 'staff' && !sentEmail ? 'Send Email' : 'Sign In'}
          </button>
        )}
        <p className="text-sm text-gray-400">
          {role === 'parent' && (
            <>Don't have an account? <Link to="/signup" className="text-blue-400">Sign up</Link></>
          )}
        </p>
      </form>
    </div>
  )
}