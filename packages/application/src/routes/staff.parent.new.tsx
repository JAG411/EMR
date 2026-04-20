import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { useState } from 'react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { authMiddleware } from '../middleware/auth'

async function requireStaff() {
	const auth = getAuth(env.DB)
	const session = await auth.api.getSession({ headers: getRequestHeaders() })
	if (!session) throw redirect({ to: '/login' })
	if ((session.user as { role?: string }).role === 'role_parent') {
		throw redirect({ to: '/dashboard' })
	}
}

export const Route = createFileRoute('/staff/parent/new')({
  component: NewParentPage,
})

const createParentUserFn = createServerFn({ method: 'POST' })
  .inputValidator((d: { name: string; email: string; pin: string }) => d)
  .middleware([authMiddleware])
  .handler(async ({ data }) => {
    await requireStaff()

    if (!/^\d{6}$/.test(data.pin)) throw new Error('PIN must be exactly 6 digits')

    const auth = getAuth(env.DB)

    await auth.api.createUser({
      body: {
        name: data.name,
        email: data.email,
        password: data.pin,
        data: { emailVerified: true, role: 'role_parent' },
      },
    })

    return { email: data.email }
  })

function NewParentPage() {
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState<{ email: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const result = await createParentUserFn({
        data: { name: name.trim(), email: email.trim(), pin },
      })
      setCreated(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  if (created) {
    return (
      <div className="p-8 max-w-lg mx-auto">
        <div className="rounded-xl border border-green-200 bg-green-50 dark:bg-green-950/30 dark:border-green-800 p-6 text-center">
          <div className="text-2xl mb-2">✓</div>
          <h2 className="text-lg font-semibold text-green-800 dark:text-green-300 mb-1">
            Account created
          </h2>
          <p className="text-sm text-green-700 dark:text-green-400 mb-1">
            <span className="font-medium">{created.email}</span> has been added
            as a Parent.
          </p>
          <p className="text-sm text-green-600 dark:text-green-500 mb-6">
            They can log in using the temporary PIN you set.
          </p>
          <div className="flex justify-center gap-3">
            <Button
              plain
              onClick={() => {
                setCreated(null)
                setName('')
                setEmail('')
                setPin('')
              }}
            >
              Add another
            </Button>
            <Button onClick={() => navigate({ to: '/dashboard' })}>Done</Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">New Parent Account</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Create a parent account and set a temporary PIN they can use to log in.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="parent-name"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
          >
            Full name
          </label>
          <Input
            id="parent-name"
            type="text"
            value={name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setName(e.target.value)
            }
            placeholder="Jane Smith"
            required
          />
        </div>

        <div>
          <label
            htmlFor="parent-email"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
          >
            Email address
          </label>
          <Input
            id="parent-email"
            type="email"
            value={email}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setEmail(e.target.value)
            }
            placeholder="jane@example.com"
            required
          />
        </div>

        <div>
          <label
            htmlFor="parent-pin"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
          >
            Temporary PIN
          </label>
          <Input
            id="parent-pin"
            type="text"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            value={pin}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
            }
            placeholder="6-digit PIN"
            required
          />
          <p className="text-xs text-zinc-400 mt-1">
            Share this PIN with the parent so they can log in.
          </p>
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-1">
          <Button
            plain
            type="button"
            onClick={() => navigate({ to: '/dashboard' })}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting || !name.trim() || !email.trim() || pin.length !== 6}
          >
            {submitting ? 'Creating…' : 'Create account'}
          </Button>
        </div>
      </form>
    </div>
  )
}
