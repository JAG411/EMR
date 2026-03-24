import { and, eq } from 'drizzle-orm'
import type { getDB } from '../database'
import type { User } from '../db/drizzle-out/schema'
import { permission, rolePermission } from '../db/drizzle-out/schema'
import { createLogger } from '../logging/logger'

export async function hasPermission(
	db: ReturnType<typeof getDB>,
	user: Pick<User, 'role'>,
	resource: string,
	action: string,
): Promise<boolean> {
	const requestId = '14'
	const logger = createLogger({ worker: 'application', requestId })
	if (!user || !user.role) {
		logger.error('User does not have a role defined', { user })
		return false
	}
	const result = await db
		.select()
		.from(rolePermission)
		.innerJoin(permission, eq(rolePermission.permissionId, permission.id))
		.where(
			and(
				eq(rolePermission.roleId, user.role),
				eq(permission.resource, resource),
				eq(permission.action, action),
			),
		)
		.limit(1)
	return result.length > 0
}
