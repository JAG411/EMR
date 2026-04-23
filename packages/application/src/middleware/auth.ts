import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { redirect } from '@tanstack/react-router'
import { createMiddleware } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'

export const authMiddleware = createMiddleware().server(
	async ({ next }) => {
		const auth = getAuth(env.DB)
		const headers = getRequestHeaders()
		let session: Awaited<ReturnType<typeof auth.api.getSession>> = null
		try {
			session = await auth.api.getSession({ headers })
		} catch {
			// getSession can throw an internal error (e.g. corrupted token).
			// Treat it the same as no session.
		}
		if (!session) {
			throw redirect({ to: '/login' })
		}
		return await next()
	},
)
