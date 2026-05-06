import { and, desc, eq, gt } from 'drizzle-orm'
import type { AppDB } from '../database'
import { verification } from './drizzle-out/schema'

export async function insertEmailVerificationCode(
	db: AppDB,
	email: string,
	code: string,
): Promise<void> {
	await db.insert(verification).values({
		id: crypto.randomUUID(),
		identifier: `email-verify:${email}`,
		value: code,
		expiresAt: new Date(Date.now() + 10 * 60 * 1000),
	})
}

export async function consumeEmailVerificationCode(
	db: AppDB,
	email: string,
	code: string,
): Promise<boolean> {
	const rows = await db
		.select()
		.from(verification)
		.where(
			and(
				eq(verification.identifier, `email-verify:${email}`),
				gt(verification.expiresAt, new Date()),
			),
		)
		.orderBy(desc(verification.createdAt))
		.limit(1)

	if (!rows.length || rows[0].value !== code) {
		return false
	}

	await db.delete(verification).where(eq(verification.id, rows[0].id))
	return true
}
