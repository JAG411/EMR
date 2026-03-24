import { sql } from 'drizzle-orm'
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const user = sqliteTable('user', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	emailVerified: integer('email_verified', { mode: 'boolean' })
		.notNull()
		.default(false),
	image: text('image'),
	role: text('role')
		.notNull()
		.default('role_parent')
		.references(() => role.id),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const session = sqliteTable('session', {
	id: text('id').primaryKey(),
	userId: text('user_id')
		.notNull()
		.references(() => user.id),
	token: text('token').notNull().unique(),
	expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
	ipAddress: text('ip_address'),
	userAgent: text('user_agent'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const account = sqliteTable('account', {
	id: text('id').primaryKey(),
	userId: text('user_id')
		.notNull()
		.references(() => user.id),
	accountId: text('account_id').notNull(),
	providerId: text('provider_id').notNull(),
	accessToken: text('access_token'),
	refreshToken: text('refresh_token'),
	accessTokenExpiresAt: integer('access_token_expires_at', {
		mode: 'timestamp',
	}),
	refreshTokenExpiresAt: integer('refresh_token_expires_at', {
		mode: 'timestamp',
	}),
	scope: text('scope'),
	idToken: text('id_token'),
	password: text('password'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const verification = sqliteTable('verification', {
	id: text('id').primaryKey(),
	identifier: text('identifier').notNull(),
	value: text('value').notNull(),
	expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const role = sqliteTable('role', {
	id: text('id').primaryKey(),
	name: text('name').notNull().unique(),
	description: text('description'),
	isSystem: integer('is_system', { mode: 'boolean' }).notNull().default(false),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const permission = sqliteTable('permission', {
	id: text('id').primaryKey(),
	name: text('name').notNull().unique(), // e.g. 'users:delete'
	description: text('description'),
	resource: text('resource').notNull(), // e.g. 'users'
	action: text('action').notNull(), // e.g. 'delete'
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const rolePermission = sqliteTable(
	'role_permission',
	{
		roleId: text('role_id')
			.notNull()
			.references(() => role.id),
		permissionId: text('permission_id')
			.notNull()
			.references(() => permission.id),
	},
	t => ({
		pk: primaryKey({ columns: [t.roleId, t.permissionId] }),
	}),
)

export const formSubmission = sqliteTable('form_submission', {
	id: text('id').primaryKey(),
	formId: text('form_id').notNull().unique(),
	// Step 1: Personal Information
	fullName: text('full_name'),
	email: text('email'),
	phone: text('phone'),
	// Step 2: Address Details
	streetAddress: text('street_address'),
	city: text('city'),
	postalCode: text('postal_code'),
	// Step 3: Additional Information
	dateOfBirth: text('date_of_birth'),
	emergencyContact: text('emergency_contact'),
	// Step 4: Signature
	signatureData: text('signature_data'),
	signatureDate: text('signature_date'),
	// Metadata
	status: text('status', { enum: ['draft', 'completed'] })
		.notNull()
		.default('draft'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export type User = typeof user.$inferSelect
export type Role = typeof role.$inferSelect
export type Permission = typeof permission.$inferSelect
export type RolePermission = typeof rolePermission.$inferSelect
export type FormSubmission = typeof formSubmission.$inferSelect
