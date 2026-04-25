import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { createFileRoute } from '@tanstack/react-router'

const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'application/pdf']
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5MB

const contentTypeToExtension: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'application/pdf': 'pdf',
}

export const Route = createFileRoute('/api/r2_bucket/release_contact_id/$')({
	server: {
		handlers: {
			POST: async ({ request }: { request: Request }) => {
				const auth = getAuth(env.DB)
				const session = await auth.api.getSession({ headers: request.headers })
				if (!session) {
					return new Response('Unauthorized', { status: 401 })
				}

				const formData = await request.formData()
				const file = formData.get('file') as File | null

				if (!file) {
					return new Response('Missing file', { status: 400 })
				}

				if (!ALLOWED_FILE_TYPES.includes(file.type)) {
					return new Response('Invalid file type', { status: 400 })
				}

				if (file.size > MAX_SIZE_BYTES) {
					return new Response('File too large', { status: 400 })
				}

				const bucket = env.rc_id_bucket
				const key = `contact-ids/${crypto.randomUUID()}.${contentTypeToExtension[file.type]}`
				await bucket.put(key, file.stream(), {
					httpMetadata: {
						contentType: file.type,
					},
				})

				return Response.json({ key })
			},
			GET: async ({ request }: { request: Request }) => {
				const auth = getAuth(env.DB)
				const session = await auth.api.getSession({ headers: request.headers })
				if (!session) {
					return new Response('Unauthorized', { status: 401 })
				}
				const url = new URL(request.url)
				const key = url.searchParams.get('key')
				if (!key) {
					return new Response('Missing key', { status: 400 })
				}
				const bucket = env.rc_id_bucket
				const object = await bucket.get(key)
				if (!object) {
					return new Response('Not found', { status: 404 })
				}

				const headers = new Headers()
				object.writeHttpMetadata(headers)

				return new Response(object.body, { headers })
			},
		},
	},
})
