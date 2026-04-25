import type { D1Database } from '@cloudflare/workers-types'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin } from 'better-auth/plugins'
import { getDB } from './database'
import * as schema from './db/drizzle-out/schema'

// Singleton for plain Cloudflare Workers — intentionally excludes tanstackStartCookies
// so this file can be bundled by Wrangler without pulling in @tanstack/start-server-core.
let cachedWorkerAuth: ReturnType<typeof createWorkerAuth> | null = null

export function getWorkerAuth(
	D1: D1Database,
): ReturnType<typeof createWorkerAuth> {
	if (!cachedWorkerAuth) {
		cachedWorkerAuth = createWorkerAuth(D1)
	}
	return cachedWorkerAuth
}

function createWorkerAuth(d1: D1Database) {
	const db = getDB(d1)
	return betterAuth({
		database: drizzleAdapter(db, {
			provider: 'sqlite',
			schema: { ...schema },
		}),
		user: {
			additionalFields: {
				role: {
					type: 'string',
					required: true,
					defaultValue: 'role_parent',
					input: false,
				},
			},
		},
		secret: process.env.BETTER_AUTH_SECRET,
		baseURL: process.env.BETTER_AUTH_BASE_URL,
		session: {
			expiresIn: 60 * 60 * 24,
		},
		plugins: [admin()],
	})
}
