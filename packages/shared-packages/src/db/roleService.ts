import { and, asc, eq } from 'drizzle-orm'
import type { AppDB } from '../database'
import { permission, role, rolePermission } from './drizzle-out/schema'

export async function getAvailableRoles(db: AppDB) {
	const roles = await db.query.role.findMany({
		orderBy: [asc(role.name)],
	})
	return roles.map(r => ({ id: r.id, name: r.name }))
}

export async function getRolesWithPermissions(db: AppDB) {
	const [roles, permissions] = await Promise.all([
		db.query.role.findMany({
			with: { rolePermissions: true },
			orderBy: [asc(role.name)],
		}),
		db.query.permission.findMany({
			orderBy: [asc(permission.resource), asc(permission.action)],
		}),
	])

	return {
		roles: roles.map(r => ({
			id: r.id,
			name: r.name,
			description: r.description,
			isSystem: r.isSystem,
			permissionIds: r.rolePermissions.map(rp => rp.permissionId),
		})),
		permissions: permissions.map(p => ({
			id: p.id,
			name: p.name,
			resource: p.resource,
			action: p.action,
		})),
	}
}

export async function createRole(
	db: AppDB,
	data: { name: string; description: string | null },
) {
	const id = `role_${data.name.toLowerCase().replace(/\s+/g, '_')}`
	await db.insert(role).values({
		id,
		name: data.name,
		description: data.description,
		isSystem: false,
	})
	return { id }
}

export async function deleteRole(db: AppDB, roleId: string) {
	const [existing] = await db
		.select()
		.from(role)
		.where(eq(role.id, roleId))
		.limit(1)
	if (!existing || existing.isSystem) {
		throw new Error('Cannot delete a system role')
	}
	await db.delete(rolePermission).where(eq(rolePermission.roleId, roleId))
	await db.delete(role).where(eq(role.id, roleId))
}

export async function setRolePermission(
	db: AppDB,
	roleId: string,
	permissionId: string,
	grant: boolean,
) {
	if (grant) {
		await db
			.insert(rolePermission)
			.values({ roleId, permissionId })
			.onConflictDoNothing()
	} else {
		await db
			.delete(rolePermission)
			.where(
				and(
					eq(rolePermission.roleId, roleId),
					eq(rolePermission.permissionId, permissionId),
				),
			)
	}
}
