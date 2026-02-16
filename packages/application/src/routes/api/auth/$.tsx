import { getAuth } from '@start-concepts/shared-packages/auth'
import { createFileRoute } from '@tanstack/react-router'
import { env } from 'cloudflare:workers'

const parentAuth = getAuth(env.DB)

export const Route = createFileRoute('/api/auth/$')({
    server: {
        handlers: {
            GET: async ({ request }:{ request: Request }) => {
                return await parentAuth.handler(request)
            },
            POST: async ({ request }:{ request: Request }) => {
                return await parentAuth.handler(request)
            },
        },
    },
})