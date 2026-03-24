import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { getDB } from '@start-concepts/shared-packages/database'
import { getAvailableRoles } from '@start-concepts/shared-packages/db/roles'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { useState } from 'react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { authMiddleware } from '../middleware/auth'

async function requireAdmin() {
	const auth = getAuth(env.DB)
	const session = await auth.api.getSession({ headers: getRequestHeaders() })
	if (!session) throw redirect({ to: '/login' })
	if ((session.user as { role?: string }).role !== 'role_admin') {
		throw redirect({ to: '/dashboard' })
	}
}

const loadRoles = createServerFn()
	.middleware([authMiddleware])
	.handler(async () => {
		await requireAdmin()
		return getAvailableRoles(getDB(env.DB))
	})

const createStaffUserFn = createServerFn({ method: 'POST' })
	.inputValidator((d: { name: string; email: string; roleId: string }) => d)
	.middleware([authMiddleware])
	.handler(async ({ data }) => {
		await requireAdmin()
		const db = getDB(env.DB)

		const existing = await db.query.user.findFirst({
			where: (u, { eq }) => eq(u.email, data.email),
		})
		if (existing) throw new Error('A user with this email already exists')

		const [roleExists] = await db.query.role.findMany({
			where: (r, { eq }) => eq(r.id, data.roleId),
		})
		if (!roleExists) throw new Error('Invalid role selected')

		await db
			.insert((await import('@start-concepts/shared-packages/schema')).user)
			.values({
				id: crypto.randomUUID(),
				name: data.name,
				email: data.email,
				emailVerified: true,
				role: data.roleId,
			})

		return { email: data.email, roleName: roleExists.name }
	})

export const Route = createFileRoute('/admin/staff/new')({
	component: NewStaffPage,
	loader: async () => loadRoles(),
})

function NewStaffPage() {
	const roles = Route.useLoaderData() as Awaited<
		ReturnType<typeof getAvailableRoles>
	>
	const navigate = useNavigate()

	const [name, setName] = useState('')
	const [email, setEmail] = useState('')
	const [roleId, setRoleId] = useState(roles[0]?.id ?? '')
	const [error, setError] = useState<string | null>(null)
	const [created, setCreated] = useState<{
		email: string
		roleName: string
	} | null>(null)
	const [submitting, setSubmitting] = useState(false)

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault()
		setError(null)
		setSubmitting(true)
		try {
			const result = await createStaffUserFn({
				data: { name: name.trim(), email: email.trim(), roleId },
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
						as{' '}
						<span className="font-medium capitalize">{created.roleName}</span>.
					</p>
					<p className="text-sm text-green-600 dark:text-green-500 mb-6">
						They can log in using a magic link at the login page.
					</p>
					<div className="flex justify-center gap-3">
						<Button
							plain
							onClick={() => {
								setCreated(null)
								setName('')
								setEmail('')
								setRoleId(roles[0]?.id ?? '')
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
				<h1 className="text-2xl font-semibold">New Staff Account</h1>
				<p className="text-sm text-zinc-500 mt-1">
					Create an account and assign a role. The user will log in via magic
					link.
				</p>
			</div>

			<form onSubmit={handleSubmit} className="space-y-5">
				<div>
					<label
						htmlFor="staff-name"
						className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
					>
						Full name
					</label>
					<Input
						id="staff-name"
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
						htmlFor="staff-email"
						className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
					>
						Email address
					</label>
					<Input
						id="staff-email"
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
						htmlFor="staff-role"
						className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
					>
						Role
					</label>
					<select
						id="staff-role"
						value={roleId}
						onChange={e => setRoleId(e.target.value)}
						className="w-full rounded-lg border border-zinc-950/10 bg-white dark:bg-zinc-900 dark:border-white/10 px-3 py-2 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
					>
						{roles.map(r => (
							<option key={r.id} value={r.id}>
								{r.name.charAt(0).toUpperCase() + r.name.slice(1)}
							</option>
						))}
					</select>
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
						disabled={submitting || !name.trim() || !email.trim() || !roleId}
					>
						{submitting ? 'Creating…' : 'Create account'}
					</Button>
				</div>
			</form>
		</div>
	)
}
