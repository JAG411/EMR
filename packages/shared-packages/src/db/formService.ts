import { eq } from 'drizzle-orm'
import type { AppDB } from '../database'
import { formSubmission } from './drizzle-out/schema'

export type FormSubmissionData = {
	formId: string
	fullName?: string | null
	email?: string | null
	phone?: string | null
	streetAddress?: string | null
	city?: string | null
	postalCode?: string | null
	dateOfBirth?: string | null
	emergencyContact?: string | null
	signatureData?: string | null
	signatureDate?: string | null
	status?: 'draft' | 'completed'
}

export async function getFormSubmission(db: AppDB, formId: string) {
	const result = await db
		.select()
		.from(formSubmission)
		.where(eq(formSubmission.formId, formId))
		.limit(1)
	return result[0] ?? null
}

export async function upsertFormSubmission(
	db: AppDB,
	data: FormSubmissionData,
) {
	const existing = await getFormSubmission(db, data.formId)
	const now = new Date()

	if (existing) {
		const { formId, ...fields } = data
		await db
			.update(formSubmission)
			.set({ ...fields, updatedAt: now })
			.where(eq(formSubmission.formId, formId))
	} else {
		await db.insert(formSubmission).values({
			id: crypto.randomUUID(),
			formId: data.formId,
			fullName: data.fullName ?? null,
			email: data.email ?? null,
			phone: data.phone ?? null,
			streetAddress: data.streetAddress ?? null,
			city: data.city ?? null,
			postalCode: data.postalCode ?? null,
			dateOfBirth: data.dateOfBirth ?? null,
			emergencyContact: data.emergencyContact ?? null,
			signatureData: data.signatureData ?? null,
			signatureDate: data.signatureDate ?? null,
			status: data.status ?? 'draft',
			createdAt: now,
			updatedAt: now,
		})
	}

	return { success: true }
}

export async function completeFormSubmission(db: AppDB, formId: string) {
	await db
		.update(formSubmission)
		.set({ status: 'completed', updatedAt: new Date() })
		.where(eq(formSubmission.formId, formId))
	return { success: true }
}
