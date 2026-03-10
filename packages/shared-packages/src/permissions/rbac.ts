import type { User } from '../db/drizzle-out/schema'
import { createLogger } from '../logging/logger'

type Permission = 'read' | 'write' | 'delete'

const rolePermissions: Record<string, Permission[]> = {
	parent: ['write'],
	staff: ['read', 'write', 'delete'],
}

export function hasPermission(
	user: Pick<User, 'role'>,
	permission: Permission,
): boolean {
	const requestId = '14'
	const logger = createLogger({ worker: 'application', requestId })
	if (!user || !user.role) {
		logger.error('User does not have a role defined', { user })
		return false
	}
	logger.info(`Checking permissions for user with role ${user.role} and permission ${permission}`)
	const permissions = rolePermissions[user.role]
	logger.debug(`Permissions for role ${user.role}: ${permissions.join(', ')}`)
	return permissions.includes(permission)
}
