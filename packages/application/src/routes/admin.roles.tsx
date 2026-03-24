import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { getDB } from '@start-concepts/shared-packages/database'
import {
	createRole,
	deleteRole,
	getRolesWithPermissions,
	setRolePermission,
} from '@start-concepts/shared-packages/db/roles'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { useState } from 'react'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import {
	Dialog,
	DialogActions,
	DialogBody,
	DialogDescription,
	DialogTitle,
} from '../components/ui/dialog'
import { Input } from '../components/ui/input'
import { authMiddleware } from '../middleware/auth'

async function requireAdmin() {
	const auth = getAuth(env.DB)
	const session = await auth.api.getSession({ headers: getRequestHeaders() })
	if (!session) throw redirect({ to: '/login' })
	if ((session.user as { role?: string }).role !== 'role_admin') {
		throw redirect({ to: '/dashboard' })
	}
	return session
}

const loadAdminData = createServerFn()
	.middleware([authMiddleware])
	.handler(async () => {
		await requireAdmin()
		return getRolesWithPermissions(getDB(env.DB))
	})

const createRoleFn = createServerFn({ method: 'POST' })
	.inputValidator((d: { name: string; description: string }) => d)
	.middleware([authMiddleware])
	.handler(async ({ data }) => {
		await requireAdmin()
		return createRole(getDB(env.DB), {
			name: data.name,
			description: data.description || null,
		})
	})

const deleteRoleFn = createServerFn({ method: 'POST' })
	.inputValidator((d: { roleId: string }) => d)
	.middleware([authMiddleware])
	.handler(async ({ data }) => {
		await requireAdmin()
		await deleteRole(getDB(env.DB), data.roleId)
	})

const setPermissionFn = createServerFn({ method: 'POST' })
	.inputValidator(
		(d: { roleId: string; permissionId: string; grant: boolean }) => d,
	)
	.middleware([authMiddleware])
	.handler(async ({ data }) => {
		await requireAdmin()
		await setRolePermission(
			getDB(env.DB),
			data.roleId,
			data.permissionId,
			data.grant,
		)
	})

export const Route = createFileRoute('/admin/roles')({
	component: AdminRolesPage,
	loader: async () => loadAdminData(),
})

type AdminData = Awaited<ReturnType<typeof getRolesWithPermissions>>
type RoleRow = AdminData['roles'][number]
type PermissionRow = AdminData['permissions'][number]

function AdminRolesPage() {
	const { roles, permissions } = Route.useLoaderData() as AdminData
	const router = useRouter()
	const [isCreating, setIsCreating] = useState(false)
	const [newRoleName, setNewRoleName] = useState('')
	const [newRoleDesc, setNewRoleDesc] = useState('')
	const [pending, setPending] = useState<string | null>(null)

	const grouped = permissions.reduce<Record<string, PermissionRow[]>>(
		(acc, p) => {
			if (!acc[p.resource]) acc[p.resource] = []
			acc[p.resource].push(p)
			return acc
		},
		{},
	)

	async function handleToggle(
		r: RoleRow,
		permissionId: string,
		currentlyGranted: boolean,
	) {
		if (r.isSystem) return
		const key = `${r.id}:${permissionId}`
		setPending(key)
		await setPermissionFn({
			data: { roleId: r.id, permissionId, grant: !currentlyGranted },
		})
		await router.invalidate()
		setPending(null)
	}

	async function handleCreateRole() {
		if (!newRoleName.trim()) return
		await createRoleFn({
			data: { name: newRoleName.trim(), description: newRoleDesc.trim() },
		})
		await router.invalidate()
		setIsCreating(false)
		setNewRoleName('')
		setNewRoleDesc('')
	}

	async function handleDeleteRole(roleId: string) {
		await deleteRoleFn({ data: { roleId } })
		await router.invalidate()
	}

	return (
		<div className="p-8 max-w-7xl mx-auto">
			<div className="flex items-center justify-between mb-6">
				<div>
					<h1 className="text-2xl font-semibold">Roles & Permissions</h1>
					<p className="text-sm text-zinc-500 mt-1">
						Manage role-based access control. System roles cannot be modified.
					</p>
				</div>
				<Button onClick={() => setIsCreating(true)}>Add Role</Button>
			</div>

			<div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700">
				<table className="w-full text-sm">
					<thead>
						<tr className="border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50">
							<th className="px-4 py-3 text-left font-medium text-zinc-500 w-52">
								Permission
							</th>
							{roles.map(r => (
								<th
									key={r.id}
									className="px-4 py-3 text-center font-medium text-zinc-700 dark:text-zinc-300 min-w-[130px]"
								>
									<div className="flex flex-col items-center gap-1.5">
										<span className="capitalize">{r.name}</span>
										{r.isSystem ? (
											<Badge color="zinc">system</Badge>
										) : (
											<button
												type="button"
												onClick={() => handleDeleteRole(r.id)}
												className="text-xs text-red-500 hover:text-red-700 dark:hover:text-red-400"
											>
												delete
											</button>
										)}
									</div>
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{Object.entries(grouped).map(([resource, perms]) => (
							<>
								<tr key={`group-${resource}`}>
									<td
										colSpan={roles.length + 1}
										className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 bg-zinc-50/80 dark:bg-zinc-800/30"
									>
										{resource}
									</td>
								</tr>
								{perms.map(perm => (
									<tr
										key={perm.id}
										className="border-t border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20"
									>
										<td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
											<span className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
												{perm.action}
											</span>
										</td>
										{roles.map(r => {
											const granted = r.permissionIds.includes(perm.id)
											const key = `${r.id}:${perm.id}`
											return (
												<td key={r.id} className="px-4 py-3 text-center">
													<input
														type="checkbox"
														checked={granted}
														// disabled={r.isSystem || pending === key}
														disabled={pending === key}
														onChange={() => handleToggle(r, perm.id, granted)}
														className="h-4 w-4 rounded border-zinc-300 text-indigo-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
													/>
												</td>
											)
										})}
									</tr>
								))}
							</>
						))}
					</tbody>
				</table>
			</div>

			<Dialog open={isCreating} onClose={() => setIsCreating(false)} size="sm">
				<DialogTitle>Add Role</DialogTitle>
				<DialogDescription>
					Create a custom role. Assign permissions using the matrix after
					creation.
				</DialogDescription>
				<DialogBody>
					<div className="space-y-4">
						<div>
							<label
								htmlFor="role-name"
								className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
							>
								Name
							</label>
							<Input
								id="role-name"
								type="text"
								value={newRoleName}
								onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
									setNewRoleName(e.target.value)
								}
								placeholder="e.g. moderator"
							/>
						</div>
						<div>
							<label
								htmlFor="role-description"
								className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
							>
								Description
							</label>
							<Input
								id="role-description"
								type="text"
								value={newRoleDesc}
								onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
									setNewRoleDesc(e.target.value)
								}
								placeholder="Optional"
							/>
						</div>
					</div>
				</DialogBody>
				<DialogActions>
					<Button plain onClick={() => setIsCreating(false)}>
						Cancel
					</Button>
					<Button onClick={handleCreateRole} disabled={!newRoleName.trim()}>
						Create
					</Button>
				</DialogActions>
			</Dialog>
		</div>
	)
}
