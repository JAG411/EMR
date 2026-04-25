import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { getDB } from '@start-concepts/shared-packages/database'
import {
	assignIntakeFormToUser,
	listAllIntakeForms,
	listAssignedIntakeForms,
	listParentUsers,
} from '@start-concepts/shared-packages/db/patients'
import { readForm } from '@start-concepts/shared-packages/permissions/forms'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { useState } from 'react'
import { Button } from '../components/ui/button'
import { Select } from '../components/ui/select'
import { authMiddleware } from '../middleware/auth'

// ─── Server functions ─────────────────────────────────────────────────────────

const loadPageFn = createServerFn()
	.middleware([authMiddleware])
	.handler(async () => {
		const auth = getAuth(env.DB)
		const session = await auth.api.getSession({ headers: getRequestHeaders() })
		const db = getDB(env.DB)
		const canRead = await readForm(db, session?.user ?? null)
		if (!canRead) throw redirect({ to: '/dashboard' })
		const role = (session?.user as { role?: string })?.role
		const isParent = role === 'role_parent'
		const forms = isParent
			? await listAssignedIntakeForms(db, session?.user?.id ?? '')
			: await listAllIntakeForms(db)
		const parentUsers = isParent ? [] : await listParentUsers(db)
		return { forms, parentUsers, isParent }
	})

const assignFormFn = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.inputValidator((d: { formId: string; userId: string }) => d)
	.handler(async ({ data }) => {
		await assignIntakeFormToUser(getDB(env.DB), data.formId, data.userId)
	})

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute('/patients')({
	component: PatientsPage,
	loader: async () => loadPageFn(),
	staleTime: 0,
	gcTime: 0,
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(value: Date | string | null | undefined) {
	if (!value) return '—'
	const d = typeof value === 'string' ? new Date(value) : value
	return d.toLocaleDateString('en-US', {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
	})
}

type ParentUser = { id: string; name: string; email: string }
type FormRow = {
	id: string
	status: 'incomplete' | 'complete' | 'archived'
	assignedToUserId: string | null
	createdAt: Date
	updatedAt: Date
}

// ─── Assign select ────────────────────────────────────────────────────────────

function AssignSelect({
	formId,
	assignedToUserId,
	parentUsers,
}: {
	formId: string
	assignedToUserId: string | null
	parentUsers: ParentUser[]
}) {
	const router = useRouter()
	const [saving, setSaving] = useState(false)

	async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
		const userId = e.target.value
		setSaving(true)
		try {
			await assignFormFn({ data: { formId, userId } })
			router.invalidate()
		} finally {
			setSaving(false)
		}
	}

	return (
		<Select
			value={assignedToUserId ?? ''}
			onChange={handleChange}
			disabled={saving}
			className="min-w-40"
		>
			<option value="">— Unassigned —</option>
			{parentUsers.map(p => (
				<option key={p.id} value={p.id}>
					{p.name} ({p.email})
				</option>
			))}
		</Select>
	)
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function PatientsPage() {
	const { forms, parentUsers, isParent } = Route.useLoaderData() as {
		forms: FormRow[]
		parentUsers: ParentUser[]
		isParent: boolean
	}

	return (
		<div className="p-8 max-w-7xl mx-auto">
			<div className="flex items-center justify-between mb-6">
				<div>
					<h1 className="text-2xl font-semibold">
						{isParent ? 'Your Forms' : 'Intake Forms'}
					</h1>
					<p className="text-sm text-zinc-500 mt-1">
						{isParent
							? 'Forms assigned to you by staff.'
							: 'All intake forms — draft and completed.'}
					</p>
				</div>
				{!isParent && <Button href="/staff/intake/new">New Intake</Button>}
			</div>

			{forms.length === 0 ? (
				<div className="rounded-xl border border-zinc-200 dark:border-zinc-700 py-20 text-center">
					<p className="text-zinc-500 dark:text-zinc-400 text-sm">
						{isParent
							? 'No forms have been assigned to you yet.'
							: 'No intake forms yet.'}
					</p>
					{!isParent && (
						<div className="mt-4">
							<Button href="/staff/intake/new">Create first intake</Button>
						</div>
					)}
				</div>
			) : (
				<div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700">
					<table className="w-full text-sm">
						<thead>
							<tr className="border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50">
								<th className="px-4 py-3 text-left font-medium text-zinc-500">
									Form ID
								</th>
								<th className="px-4 py-3 text-left font-medium text-zinc-500">
									Status
								</th>
								{!isParent && (
									<th className="px-4 py-3 text-left font-medium text-zinc-500">
										Assigned To
									</th>
								)}
								<th className="px-4 py-3 text-left font-medium text-zinc-500">
									Last Updated
								</th>
								<th className="px-4 py-3 text-left font-medium text-zinc-500">
									Created
								</th>
								<th className="px-4 py-3" />
							</tr>
						</thead>
						<tbody>
							{forms.map(form => (
								<tr
									key={form.id}
									className="border-t border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20"
								>
									<td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-400">
										{form.id.slice(0, 8)}…
									</td>
									<td className="px-4 py-3">
										<span
											className={
												form.status === 'complete'
													? 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
													: form.status === 'archived'
														? 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
														: 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
											}
										>
											{form.status === 'complete'
												? 'Complete'
												: form.status === 'archived'
													? 'Archived'
													: 'Incomplete'}
										</span>
									</td>
									{!isParent && (
										<td className="px-4 py-3">
											<AssignSelect
												formId={form.id}
												assignedToUserId={form.assignedToUserId}
												parentUsers={parentUsers}
											/>
										</td>
									)}
									<td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
										{formatDate(form.updatedAt)}
									</td>
									<td className="px-4 py-3 text-zinc-500 dark:text-zinc-500">
										{formatDate(form.createdAt)}
									</td>
									<td className="px-4 py-3 text-right">
										{form.status === 'incomplete' && (
											<Button href={`/writeForm?formId=${form.id}`} outline>
												Open
											</Button>
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
					<div className="px-4 py-2 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-400 text-right">
						{forms.length} {forms.length === 1 ? 'form' : 'forms'}
					</div>
				</div>
			)}
		</div>
	)
}
