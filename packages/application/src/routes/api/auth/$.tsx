import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { createFileRoute } from '@tanstack/react-router'

const parentAuth = getAuth(env.DB)

export const Route = createFileRoute('/api/auth/$')({
	server: {
		handlers: {
			GET: async ({ request }: { request: Request }) => {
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
