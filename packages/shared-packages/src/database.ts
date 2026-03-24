import type { D1Database } from '@cloudflare/workers-types'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import { drizzle } from 'drizzle-orm/d1'
import * as relations from './db/drizzle-out/relations'
import * as schema from './db/drizzle-out/schema'

const fullSchema = { ...schema, ...relations }
export type AppDB = DrizzleD1Database<typeof fullSchema>

let cachedDB: AppDB | null = null

export function getDB(D1: D1Database): AppDB {
	if (!cachedDB) {
		cachedDB = drizzle(D1, { schema: fullSchema })
	}
	return cachedDB
}
