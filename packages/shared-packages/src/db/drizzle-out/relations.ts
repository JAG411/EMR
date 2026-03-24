// biome-ignore lint/correctness/noUnusedImports: <TODO: Remove this once we have a real relations>
import { relations } from 'drizzle-orm/relations'
// biome-ignore lint/correctness/noUnusedImports: <TODO: Remove this once we have a model>
import {
	account,
	permission,
	role,
	rolePermission,
	session,
	user,
} from './schema'

export const userRelations = relations(user, ({ many, one }) => ({
	sessions: many(session),
	accounts: many(account),
	role: one(role, { fields: [user.role], references: [role.id] }),
}))

export const sessionRelations = relations(session, ({ one }) => ({
	user: one(user, { fields: [session.userId], references: [user.id] }),
}))

export const accountRelations = relations(account, ({ one }) => ({
	user: one(user, { fields: [account.userId], references: [user.id] }),
}))

export const roleRelations = relations(role, ({ many }) => ({
	users: many(user),
	rolePermissions: many(rolePermission),
}))

export const permissionRelations = relations(permission, ({ many }) => ({
	rolePermissions: many(rolePermission),
}))

export const rolePermsissionRelations = relations(
	rolePermission,
	({ one }) => ({
		role: one(role, { fields: [rolePermission.roleId], references: [role.id] }),
		permission: one(permission, {
			fields: [rolePermission.permissionId],
			references: [permission.id],
		}),
	}),
)
