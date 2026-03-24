import type { getDB } from '../database'
import type { User } from '../db/drizzle-out/schema'
import { hasPermission } from './rbac'

export function readRoles(
	db: ReturnType<typeof getDB>,
	user: Pick<User, 'role'> | null,
) {
	if (!user) return false
	return hasPermission(db, user, 'roles', 'read')
}

export function writeRoles(
	db: ReturnType<typeof getDB>,
	user: Pick<User, 'role'> | null,
) {
	if (!user) return false
	return hasPermission(db, user, 'roles', 'write')
}

export function deleteRoles(
	db: ReturnType<typeof getDB>,
	user: Pick<User, 'role'> | null,
) {
	if (!user) return false
	return hasPermission(db, user, 'roles', 'delete')
}
