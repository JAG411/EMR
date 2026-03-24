import type { D1Database } from '@cloudflare/workers-types'
import { sql } from 'drizzle-orm'
import { getDB } from '../database'
import { permission, role, rolePermission } from './drizzle-out/schema'

// System roles — isSystem: true protects them from admin deletion
const SYSTEM_ROLES = [
	{
		id: 'role_admin',
		name: 'admin',
		description: 'Full access',
		isSystem: true,
	},
	{
		id: 'role_staff',
		name: 'staff',
		description: 'Staff access',
		isSystem: true,
	},
	{
		id: 'role_parent',
		name: 'parent',
		description: 'Parent access',
		isSystem: true,
	},
] satisfies (typeof role.$inferInsert)[]

const PERMISSIONS = [
	{
		id: 'perm_forms_read',
		name: 'forms:read',
		resource: 'forms',
		action: 'read',
	},
	{
		id: 'perm_forms_write',
		name: 'forms:write',
		resource: 'forms',
		action: 'write',
	},
	{
		id: 'perm_forms_delete',
		name: 'forms:delete',
		resource: 'forms',
		action: 'delete',
	},
] satisfies (typeof permission.$inferInsert)[]

// role_admin gets all permissions; role_staff gets read/write/delete; role_parent gets write only
const ROLE_PERMISSIONS = [
	{ roleId: 'role_admin', permissionId: 'perm_forms_read' },
	{ roleId: 'role_admin', permissionId: 'perm_forms_write' },
	{ roleId: 'role_admin', permissionId: 'perm_forms_delete' },
	{ roleId: 'role_staff', permissionId: 'perm_forms_read' },
	{ roleId: 'role_staff', permissionId: 'perm_forms_write' },
	{ roleId: 'role_staff', permissionId: 'perm_forms_delete' },
	{ roleId: 'role_parent', permissionId: 'perm_forms_write' },
] satisfies (typeof rolePermission.$inferInsert)[]

export async function seed(D1: D1Database) {
	const db = getDB(D1)

	await db.insert(role).values(SYSTEM_ROLES).onConflictDoNothing()

	await db.insert(permission).values(PERMISSIONS).onConflictDoNothing()

	await db.insert(rolePermission).values(ROLE_PERMISSIONS).onConflictDoNothing()
}
