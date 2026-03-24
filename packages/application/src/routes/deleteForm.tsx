import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { getDB } from '@start-concepts/shared-packages/database'
import { deleteForm } from '@start-concepts/shared-packages/permissions/forms'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { authMiddleware } from '../middleware/auth'

const Server = createServerFn()
	.middleware([authMiddleware])
	.handler(async () => {
		const auth = getAuth(env.DB)
		const session = await auth.api.getSession({ headers: getRequestHeaders() })
		const db = getDB(env.DB)
		const canRead = await deleteForm(db, session?.user ?? null)
		if (!canRead) {
			throw redirect({ to: '/dashboard' })
		}
		return { authenticated: true }
	})

export const Route = createFileRoute('/deleteForm')({
	component: RouteComponent,
	beforeLoad: async () => {
		await Server()
	},
})

function RouteComponent() {
	return <div>Delete Form</div>
}
