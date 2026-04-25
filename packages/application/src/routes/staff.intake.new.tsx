import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { getDB } from '@start-concepts/shared-packages/database'
import {
	listParentUsers,
	saveIntakeFormDraft,
} from '@start-concepts/shared-packages/db/patients'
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

const loadParentUsersFn = createServerFn()
	.middleware([authMiddleware])
	.handler(async () => {
		await requireStaff()
		return listParentUsers(getDB(env.DB))
	})

const createParentFn = createServerFn({ method: 'POST' })
	.inputValidator((d: { name: string; email: string; pin: string }) => d)
	.middleware([authMiddleware])
	.handler(async ({ data }) => {
		await requireStaff()
		if (!/^\d{6}$/.test(data.pin))
			throw new Error('PIN must be exactly 6 digits')
		const auth = getAuth(env.DB)
		const result = await auth.api.createUser({
			body: {
				name: data.name,
				email: data.email,
				password: data.pin,
				data: { emailVerified: true, role: 'role_parent' },
			},
		})
		return { id: result.user.id as string }
	})

const createFormFn = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.inputValidator((d: { formId: string; assignedToUserId: string }) => d)
	.handler(async ({ data }) => {
		await requireStaff()
		const auth = getAuth(env.DB)
		const session = await auth.api.getSession({ headers: getRequestHeaders() })
		await saveIntakeFormDraft(
			getDB(env.DB),
			data.formId,
			null,
			null,
			session?.user?.id ?? null,
			data.assignedToUserId,
		)
		const dataService = (env as typeof env & { DATA_SERVICE: Fetcher })
			.DATA_SERVICE
		await dataService.fetch(
			`https://internal/intake-form/created?formId=${data.formId}`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ formId: data.formId }),
			},
		)
	})

type ParentUser = Awaited<ReturnType<typeof listParentUsers>>[number]

export const Route = createFileRoute('/staff/intake/new')({
	component: IntakeNewPage,
	loader: async () => loadParentUsersFn(),
})

function IntakeNewPage() {
	const parents = Route.useLoaderData() as ParentUser[]
	const navigate = useNavigate()

	const [mode, setMode] = useState<'existing' | 'new'>('existing')

	// Existing parent state
	const [search, setSearch] = useState('')
	const [selectedId, setSelectedId] = useState<string | null>(null)

	// New parent state
	const [name, setName] = useState('')
	const [email, setEmail] = useState('')
	const [pin, setPin] = useState('')
	const [error, setError] = useState<string | null>(null)
	const [submitting, setSubmitting] = useState(false)

	const filtered = parents.filter(
		p =>
			p.name.toLowerCase().includes(search.toLowerCase()) ||
			p.email.toLowerCase().includes(search.toLowerCase()),
	)

	async function startForm(userId: string) {
		const formId = crypto.randomUUID()
		await createFormFn({ data: { formId, assignedToUserId: userId } })
		navigate({
			to: '/writeForm',
			search: { formId, assignedTo: userId },
		})
	}

	async function handleCreate(e: React.FormEvent) {
		e.preventDefault()
		setError(null)
		setSubmitting(true)
		try {
			const result = await createParentFn({
				data: { name: name.trim(), email: email.trim(), pin },
			})
			startForm(result.id)
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Something went wrong')
			setSubmitting(false)
		}
	}

	return (
		<div className="p-8 max-w-lg mx-auto">
			<div className="mb-6">
				<h1 className="text-2xl font-semibold">New Intake Form</h1>
				<p className="text-sm text-zinc-500 mt-1">
					Link this form to a parent account before continuing.
				</p>
			</div>

			{/* Mode toggle */}
			<div className="flex rounded-lg border border-zinc-200 dark:border-zinc-700 p-1 mb-6 gap-1">
				<button
					type="button"
					onClick={() => setMode('existing')}
					className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
						mode === 'existing'
							? 'bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white'
							: 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
					}`}
				>
					Existing parent
				</button>
				<button
					type="button"
					onClick={() => setMode('new')}
					className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
						mode === 'new'
							? 'bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white'
							: 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
					}`}
				>
					New parent
				</button>
			</div>

			{mode === 'existing' ? (
				<div className="space-y-4">
					<Input
						type="text"
						placeholder="Search by name or email…"
						value={search}
						onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
							setSearch(e.target.value)
						}
					/>

					{filtered.length === 0 ? (
						<p className="text-sm text-zinc-400 text-center py-4">
							No parent accounts found.
						</p>
					) : (
						<ul className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden">
							{filtered.map(p => (
								<li key={p.id}>
									<button
										type="button"
										onClick={() => setSelectedId(p.id)}
										aria-pressed={selectedId === p.id}
										className={`w-full flex items-center justify-between px-4 py-3 transition-colors ${
											selectedId === p.id
												? 'bg-blue-50 dark:bg-blue-950/30'
												: 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
										}`}
									>
										<div>
											<p className="text-sm font-medium text-zinc-900 dark:text-white">
												{p.name}
											</p>
											<p className="text-xs text-zinc-500">{p.email}</p>
										</div>
										{selectedId === p.id && (
											<span className="text-blue-600 dark:text-blue-400 text-sm font-medium">
												Selected
											</span>
										)}
									</button>
								</li>
							))}
						</ul>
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
							disabled={!selectedId}
							onClick={() => selectedId && startForm(selectedId)}
						>
							Start intake
						</Button>
					</div>
				</div>
			) : (
				<form onSubmit={handleCreate} className="space-y-5">
					<div>
						<label
							htmlFor="new-parent-name"
							className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
						>
							Full name
						</label>
						<Input
							id="new-parent-name"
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
							htmlFor="new-parent-email"
							className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
						>
							Email address
						</label>
						<Input
							id="new-parent-email"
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
							htmlFor="new-parent-pin"
							className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
						>
							Temporary PIN
						</label>
						<Input
							id="new-parent-pin"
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
							disabled={
								submitting || !name.trim() || !email.trim() || pin.length !== 6
							}
						>
							{submitting ? 'Creating…' : 'Create & start intake'}
						</Button>
					</div>
				</form>
			)}
		</div>
	)
}
