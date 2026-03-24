import type { getDB } from '../database'
import type { User } from '../db/drizzle-out/schema'
import { hasPermission } from './rbac'

export function readForm(
	db: ReturnType<typeof getDB>,
	user: Pick<User, 'role'> | null,
) {
	if (!user) return false
	return hasPermission(db, user, 'forms', 'read')
}

export function writeForm(
	db: ReturnType<typeof getDB>,
	user: Pick<User, 'role'> | null,
) {
	if (!user) return false
	return hasPermission(db, user, 'forms', 'write')
}

export function deleteForm(
	db: ReturnType<typeof getDB>,
	user: Pick<User, 'role'> | null,
) {
	if (!user) return false
	return hasPermission(db, user, 'forms', 'delete')
}
