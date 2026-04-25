import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { createFileRoute } from '@tanstack/react-router'

const parentAuth = getAuth(env.DB)

export const Route = createFileRoute('/api/auth/$')({
	server: {
		handlers: {
			GET: async ({ request }: { request: Request }) => {
				// const url = new URL(request.url)

				// if (url.pathname.endsWith('/magic-link/verify')) {
				// 	const token = url.searchParams.get('token')
				// 	if (token) {
				// 		const now = Math.floor(Date.now() / 1000)

				// 		// Read the record before better-auth deletes it
				// 		const { results: before } = await env.DB.prepare(
				// 			'SELECT * FROM verification WHERE value = ?',
				// 		).bind(token).all()
				// 		const record = before[0] as
				// 			| { identifier: string; value: string; expires_at: number }
				// 			| undefined

				// 		const response = await parentAuth.handler(request)

				// 		// Confirm success by checking whether better-auth deleted the record
				// 		// (it only deletes on a successful verify, not on error)
				// 		if (record && record.expires_at > now) {
				// 			const { results: after } = await env.DB.prepare(
				// 				'SELECT id FROM verification WHERE value = ?',
				// 			).bind(token).all()

				// 			if (after.length === 0) {
				// 				// better-auth consumed it — re-insert so the link stays usable
				// 				await env.DB.prepare(
				// 					`INSERT INTO verification
				// 					 (id, identifier, value, expires_at, created_at, updated_at)
				// 					 VALUES (?, ?, ?, ?, ?, ?)`,
				// 				)
				// 					.bind(
				// 						crypto.randomUUID(),
				// 						record.identifier,
				// 						record.value,
				// 						record.expires_at,
				// 						now,
				// 						now,
				// 					)
				// 					.run()
				// 			}
				// 		}

				// 		return response
				// 	}
				// }

				return await parentAuth.handler(request)
			},
			POST: async ({ request }: { request: Request }) => {
				return await parentAuth.handler(request)
			},
		},
	},
})

// export async function GET({ request, context }:{ request: Request, context: any }) {
//     const auth = getAuth(context.cloudflare.env.DB);
//     return await auth.handler(request)
// }

// export async function POST({ request, context }:{ request: Request, context: any }) {
//     const auth = getAuth(context.cloudflare.env.DB);
//     return await auth.handler(request)
// }
