import type { D1Database } from '@cloudflare/workers-types'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from './db/drizzle-out/schema'

let cachedDB: ReturnType<typeof getDB> | null = null

export function getDB(D1: D1Database): ReturnType<typeof drizzle> {
	if (!cachedDB) {
		cachedDB = drizzle(D1, { schema })
	}
	return cachedDB
}
