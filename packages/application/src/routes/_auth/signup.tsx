import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { signUp } from '../../auth'

export const Route = createFileRoute('/_auth/signup')({
  component: SignupPage,
})

function SignupPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    setIsLoading(true)
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)

    const result = await signUp.email({
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      password: formData.get('password') as string,
    })

    setIsLoading(false)

    if (result.error) {
      setError(result.error.message ?? null)
    } else {
      navigate({ to: '/login' })
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 p-8">
        <h1 className="text-2xl font-bold text-white">Create Account</h1>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <input
          name="name"
          type="text"
          placeholder="Name"
          required
          className="w-full rounded bg-gray-800 px-4 py-2 text-white"
        />
        <input
          name="email"
          type="email"
          placeholder="Email"
          required
          className="w-full rounded bg-gray-800 px-4 py-2 text-white"
        />
        <input
          name="password"
          type="password"
          placeholder="Password"
          required
          className="w-full rounded bg-gray-800 px-4 py-2 text-white"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          {isLoading ? "Creating account..." : "Create Account"}
        </button>
        <p className="text-sm text-gray-400">
          Already have an account? <Link to="/login" className="text-blue-400">Sign in</Link>
        </p>
      </form>
    </div>
  )
}