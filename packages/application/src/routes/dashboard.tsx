import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { getDB } from '@start-concepts/shared-packages/database'
import {
	readForm,
	writeForm,
} from '@start-concepts/shared-packages/permissions/forms'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { Button } from '../components/ui/button'
import { authMiddleware } from '../middleware/auth'

const Server = createServerFn()
	.middleware([authMiddleware])
	.handler(async () => {
		const auth = getAuth(env.DB)
		const session = await auth.api.getSession({ headers: getRequestHeaders() })
		const db = getDB(env.DB)
		const canReadForms = await readForm(db, session?.user as { role: string })
		const canWriteForms = await writeForm(db, session?.user as { role: string })
		return {
			role: (session?.user as { role?: string })?.role ?? null,
			canReadForms,
			canWriteForms,
		}
})

export const Route = createFileRoute('/dashboard')({
	component: RouteComponent,
	loader: async () => Server(),
	staleTime: 0,
	gcTime: 0,
})

function RouteComponent() {
	const { role, canReadForms, canWriteForms } = Route.useLoaderData()
	const isAdmin = role === 'role_admin'
	const isParent = role === 'role_parent'

	return (
		<div className="p-8 max-w-4xl mx-auto">
			<h1 className="text-2xl font-semibold mb-6">Dashboard</h1>

			<div className="mb-8">
				<h2 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-3">
					Patients
				</h2>
				<div className="flex gap-3">
					<Button href="/patients">View All Patients</Button>
					{canWriteForms && (
						<Button href="/staff/intake/new" outline>
							New Intake
						</Button>
					)}
				</div>
			</div>

			{isAdmin && (
				<div className="mb-8">
					<h2 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-3">
						Admin
					</h2>
					<div className="flex gap-3">
						<Button href="/admin/roles">Roles & Permissions</Button>
						<Button href="/admin/staff/new">New Staff Account</Button>
					</div>
				</div>
			)}

			{/* {!isParent && (
				<div className="mb-8">
					<h2 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-3">
						Staff
					</h2>
					<div className="flex gap-3">
						<Button href="/staff/parent/new">New Parent Account</Button>
					</div>
				</div>
			)} */}
		</div>
	)
}
