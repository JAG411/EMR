import { eq } from 'drizzle-orm'
import type { AppDB } from '../database'
import {
	dmeProviders,
	guardians,
	homeCareProviders,
	householdMembers,
	intakeForms,
	patientAllergies,
	patientDiagnoses,
	patientFeeding,
	patientHospitalInfo,
	patientImmunizations,
	patientInsurance,
	patientMedicalHistory,
	patientMedications,
	patientPharmacies,
	patientPhysicians,
	patientSurgeries,
	patients,
	referrals,
	releaseContacts,
	socialServicesProviders,
	therapyEvaluations,
	user,
} from './drizzle-out/schema'

// ─── Types ────────────────────────────────────────────────────────────────────

export type CreatePatientData = {
	firstName: string
	lastName: string
	middleInitial?: string | null
	suffix?: string | null
	dateOfBirth?: string | null
	ssn?: string | null
	gender?: string | null
	medicaidNumber?: string | null
	startOfCare?: Date | null
	photoMediaConsent?: boolean
	address?: string | null
	aptUnit?: string | null
	city?: string | null
	zipCode?: string | null
	createdByUserId?: string | null
}

export type UpsertFeedingData = {
	formula?: string | null
	route?: string | null
	frequency?: string | null
	breastfed?: boolean
	breastfedDuration?: string | null
	formulaFed?: boolean
	feedingOther?: string | null
	sleepPatterns?: string | null
}

export type UpsertMedicalHistoryData = {
	lastPcpVisit?: string | null
	pastMedicalHistory?: string | null
	bloodTransfusion?: boolean
	bloodTransfusionWhen?: string | null
	bloodTransfusionWhere?: string | null
	birthTermType?: 'full' | 'premature' | null
	birthWeeks?: string | null
	birthWeight?: string | null
	birthHospital?: string | null
	birthProblems?: string | null
}

export type UpsertImmunizationsData = {
	chickenPox?: boolean
	measles?: boolean
	hiv?: boolean
	tuberculosis?: boolean
	other?: string | null
}

export type UpsertHospitalInfoData = {
	hospitalOfChoice?: string | null
	dnrOrder?: boolean
}

export type UpsertInsuranceData = {
	primaryType?: 'medicaid' | 'private' | null
	primaryMedicaidNumber?: string | null
	primaryProviderName?: string | null
	secondaryProviderName?: string | null
	insuranceNotes?: string | null
}

export type UpsertReferralData = {
	dateOfReferral?: Date | null
	status?: string | null
	personCallingReferral?: string | null
	referralPhone?: string | null
	referralSource?: string | null
	otherSourceNotes?: string | null
	presentlyAtHospital?: boolean
	hospitalRoomUnit?: string | null
	transportNeeded?: boolean
	initialTourAndIntakeDate?: Date | null
	notes?: string | null
}

// ─── Patient CRUD ─────────────────────────────────────────────────────────────

export async function createPatient(db: AppDB, data: CreatePatientData) {
	const id = crypto.randomUUID()
	const now = new Date()
	await db.insert(patients).values({
		id,
		firstName: data.firstName,
		lastName: data.lastName,
		middleInitial: data.middleInitial ?? null,
		suffix: data.suffix ?? null,
		dateOfBirth: data.dateOfBirth ?? null,
		ssn: data.ssn ?? null,
		gender: data.gender ?? null,
		medicaidNumber: data.medicaidNumber ?? null,
		startOfCare: data.startOfCare ?? null,
		photoMediaConsent: data.photoMediaConsent ?? false,
		address: data.address ?? null,
		aptUnit: data.aptUnit ?? null,
		city: data.city ?? null,
		zipCode: data.zipCode ?? null,
		createdByUserId: data.createdByUserId ?? null,
		createdAt: now,
		updatedAt: now,
	})
	return { id }
}

export async function listPatients(db: AppDB) {
	return db
		.select({
			id: patients.id,
			firstName: patients.firstName,
			lastName: patients.lastName,
			dateOfBirth: patients.dateOfBirth,
			medicaidNumber: patients.medicaidNumber,
			startOfCare: patients.startOfCare,
			createdAt: patients.createdAt,
		})
		.from(patients)
		.orderBy(patients.lastName, patients.firstName)
}

export async function getPatient(db: AppDB, patientId: string) {
	const result = await db
		.select()
		.from(patients)
		.where(eq(patients.id, patientId))
		.limit(1)
	return result[0] ?? null
}

export async function getPatientWithAll(db: AppDB, patientId: string) {
	const [
		patient,
		feeding,
		medicalHistory,
		immunizations,
		hospitalInfo,
		insurance,
		referral,
		homeCareProvider,
		dmeProvider,
		pharmacy,
		socialServicesProvider,
		medications,
		members,
		patientGuardians,
		contacts,
		allergies,
		diagnoses,
		surgeries,
		physicians,
		therapy,
	] = await Promise.all([
		db.select().from(patients).where(eq(patients.id, patientId)).limit(1),
		db
			.select()
			.from(patientFeeding)
			.where(eq(patientFeeding.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(patientMedicalHistory)
			.where(eq(patientMedicalHistory.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(patientImmunizations)
			.where(eq(patientImmunizations.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(patientHospitalInfo)
			.where(eq(patientHospitalInfo.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(patientInsurance)
			.where(eq(patientInsurance.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(referrals)
			.where(eq(referrals.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(homeCareProviders)
			.where(eq(homeCareProviders.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(dmeProviders)
			.where(eq(dmeProviders.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(patientPharmacies)
			.where(eq(patientPharmacies.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(socialServicesProviders)
			.where(eq(socialServicesProviders.patientId, patientId))
			.limit(1),
		db
			.select()
			.from(patientMedications)
			.where(eq(patientMedications.patientId, patientId)),
		db
			.select()
			.from(householdMembers)
			.where(eq(householdMembers.patientId, patientId)),
		db
			.select()
			.from(guardians)
			.where(eq(guardians.patientId, patientId))
			.orderBy(guardians.orderIndex),
		db
			.select()
			.from(releaseContacts)
			.where(eq(releaseContacts.patientId, patientId)),
		db
			.select()
			.from(patientAllergies)
			.where(eq(patientAllergies.patientId, patientId)),
		db
			.select()
			.from(patientDiagnoses)
			.where(eq(patientDiagnoses.patientId, patientId))
			.orderBy(patientDiagnoses.orderIndex),
		db
			.select()
			.from(patientSurgeries)
			.where(eq(patientSurgeries.patientId, patientId))
			.orderBy(patientSurgeries.orderIndex),
		db
			.select()
			.from(patientPhysicians)
			.where(eq(patientPhysicians.patientId, patientId))
			.orderBy(patientPhysicians.orderIndex),
		db
			.select()
			.from(therapyEvaluations)
			.where(eq(therapyEvaluations.patientId, patientId)),
	])

	if (!patient[0]) return null

	return {
		...patient[0],
		feeding: feeding[0] ?? null,
		medicalHistory: medicalHistory[0] ?? null,
		immunizations: immunizations[0] ?? null,
		hospitalInfo: hospitalInfo[0] ?? null,
		insurance: insurance[0] ?? null,
		referral: referral[0] ?? null,
		homeCareProvider: homeCareProvider[0] ?? null,
		dmeProvider: dmeProvider[0] ?? null,
		pharmacy: pharmacy[0] ?? null,
		socialServicesProvider: socialServicesProvider[0] ?? null,
		medications,
		householdMembers: members,
		guardians: patientGuardians,
		releaseContacts: contacts,
		allergies,
		diagnoses,
		surgeries,
		physicians,
		therapyEvaluations: therapy,
	}
}

// ─── Section Upserts ──────────────────────────────────────────────────────────

export async function upsertPatientFeeding(
	db: AppDB,
	patientId: string,
	data: UpsertFeedingData,
) {
	const existing = await db
		.select({ id: patientFeeding.id })
		.from(patientFeeding)
		.where(eq(patientFeeding.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(patientFeeding)
			.set({ ...data, updatedAt: now })
			.where(eq(patientFeeding.patientId, patientId))
	} else {
		await db.insert(patientFeeding).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function upsertPatientMedicalHistory(
	db: AppDB,
	patientId: string,
	data: UpsertMedicalHistoryData,
) {
	const existing = await db
		.select({ id: patientMedicalHistory.id })
		.from(patientMedicalHistory)
		.where(eq(patientMedicalHistory.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(patientMedicalHistory)
			.set({ ...data, updatedAt: now })
			.where(eq(patientMedicalHistory.patientId, patientId))
	} else {
		await db.insert(patientMedicalHistory).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function upsertPatientImmunizations(
	db: AppDB,
	patientId: string,
	data: UpsertImmunizationsData,
) {
	const existing = await db
		.select({ id: patientImmunizations.id })
		.from(patientImmunizations)
		.where(eq(patientImmunizations.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(patientImmunizations)
			.set({ ...data, updatedAt: now })
			.where(eq(patientImmunizations.patientId, patientId))
	} else {
		await db.insert(patientImmunizations).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function upsertPatientHospitalInfo(
	db: AppDB,
	patientId: string,
	data: UpsertHospitalInfoData,
) {
	const existing = await db
		.select({ id: patientHospitalInfo.id })
		.from(patientHospitalInfo)
		.where(eq(patientHospitalInfo.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(patientHospitalInfo)
			.set({ ...data, updatedAt: now })
			.where(eq(patientHospitalInfo.patientId, patientId))
	} else {
		await db.insert(patientHospitalInfo).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function upsertPatientInsurance(
	db: AppDB,
	patientId: string,
	data: UpsertInsuranceData,
) {
	const existing = await db
		.select({ id: patientInsurance.id })
		.from(patientInsurance)
		.where(eq(patientInsurance.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(patientInsurance)
			.set({ ...data, updatedAt: now })
			.where(eq(patientInsurance.patientId, patientId))
	} else {
		await db.insert(patientInsurance).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function upsertReferral(
	db: AppDB,
	patientId: string,
	data: UpsertReferralData,
) {
	const existing = await db
		.select({ id: referrals.id })
		.from(referrals)
		.where(eq(referrals.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(referrals)
			.set({ ...data, updatedAt: now })
			.where(eq(referrals.patientId, patientId))
	} else {
		await db.insert(referrals).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function upsertHomeCareProvider(
	db: AppDB,
	patientId: string,
	data: {
		providerName?: string | null
		phone?: string | null
		fax?: string | null
	},
) {
	const existing = await db
		.select({ id: homeCareProviders.id })
		.from(homeCareProviders)
		.where(eq(homeCareProviders.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(homeCareProviders)
			.set({ ...data, updatedAt: now })
			.where(eq(homeCareProviders.patientId, patientId))
	} else {
		await db.insert(homeCareProviders).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function upsertDmeProvider(
	db: AppDB,
	patientId: string,
	data: {
		providerName?: string | null
		phone?: string | null
		fax?: string | null
	},
) {
	const existing = await db
		.select({ id: dmeProviders.id })
		.from(dmeProviders)
		.where(eq(dmeProviders.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(dmeProviders)
			.set({ ...data, updatedAt: now })
			.where(eq(dmeProviders.patientId, patientId))
	} else {
		await db.insert(dmeProviders).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function upsertPatientPharmacy(
	db: AppDB,
	patientId: string,
	data: {
		pharmacyName?: string | null
		phone?: string | null
		fax?: string | null
	},
) {
	const existing = await db
		.select({ id: patientPharmacies.id })
		.from(patientPharmacies)
		.where(eq(patientPharmacies.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(patientPharmacies)
			.set({ ...data, updatedAt: now })
			.where(eq(patientPharmacies.patientId, patientId))
	} else {
		await db.insert(patientPharmacies).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function upsertSocialServicesProvider(
	db: AppDB,
	patientId: string,
	data: { providerName?: string | null },
) {
	const existing = await db
		.select({ id: socialServicesProviders.id })
		.from(socialServicesProviders)
		.where(eq(socialServicesProviders.patientId, patientId))
		.limit(1)
	const now = new Date()
	if (existing[0]) {
		await db
			.update(socialServicesProviders)
			.set({ ...data, updatedAt: now })
			.where(eq(socialServicesProviders.patientId, patientId))
	} else {
		await db.insert(socialServicesProviders).values({
			id: crypto.randomUUID(),
			patientId,
			...data,
			createdAt: now,
			updatedAt: now,
		})
	}
}

// ─── List-based Section Helpers ───────────────────────────────────────────────

export async function addMedication(
	db: AppDB,
	patientId: string,
	data: {
		medicationName: string
		dosage?: string | null
		frequency?: string | null
		prescribedBy?: string | null
	},
) {
	const now = new Date()
	await db.insert(patientMedications).values({
		id: crypto.randomUUID(),
		patientId,
		...data,
		createdAt: now,
		updatedAt: now,
	})
}

export async function deleteMedication(db: AppDB, medicationId: string) {
	await db
		.delete(patientMedications)
		.where(eq(patientMedications.id, medicationId))
}

export async function addHouseholdMember(
	db: AppDB,
	patientId: string,
	data: { name: string; relationship?: string | null },
) {
	const now = new Date()
	await db.insert(householdMembers).values({
		id: crypto.randomUUID(),
		patientId,
		...data,
		createdAt: now,
		updatedAt: now,
	})
}

export async function deleteHouseholdMember(db: AppDB, memberId: string) {
	await db.delete(householdMembers).where(eq(householdMembers.id, memberId))
}

export async function addGuardian(
	db: AppDB,
	patientId: string,
	data: {
		orderIndex: number
		firstName: string
		lastName?: string | null
		relationship?: string | null
		phone?: string | null
		secondaryPhone?: string | null
		email?: string | null
		primaryLanguage?: string | null
	},
) {
	const now = new Date()
	await db.insert(guardians).values({
		id: crypto.randomUUID(),
		patientId,
		...data,
		createdAt: now,
		updatedAt: now,
	})
}

export async function deleteGuardian(db: AppDB, guardianId: string) {
	await db.delete(guardians).where(eq(guardians.id, guardianId))
}

export async function addReleaseContact(
	db: AppDB,
	patientId: string,
	data: {
		firstName: string
		lastName?: string | null
		relationship?: string | null
		phone?: string | null
		secondaryPhone?: string | null
		idOnFile?: boolean
	},
) {
	const now = new Date()
	await db.insert(releaseContacts).values({
		id: crypto.randomUUID(),
		patientId,
		...data,
		createdAt: now,
		updatedAt: now,
	})
}

export async function deleteReleaseContact(db: AppDB, contactId: string) {
	await db.delete(releaseContacts).where(eq(releaseContacts.id, contactId))
}

export async function addAllergy(
	db: AppDB,
	patientId: string,
	data: { allergen: string; reaction?: string | null },
) {
	const now = new Date()
	await db.insert(patientAllergies).values({
		id: crypto.randomUUID(),
		patientId,
		...data,
		createdAt: now,
		updatedAt: now,
	})
}

export async function deleteAllergy(db: AppDB, allergyId: string) {
	await db.delete(patientAllergies).where(eq(patientAllergies.id, allergyId))
}

export async function addDiagnosis(
	db: AppDB,
	patientId: string,
	data: {
		orderIndex: number
		diagnosisCode?: string | null
		description?: string | null
	},
) {
	const now = new Date()
	await db.insert(patientDiagnoses).values({
		id: crypto.randomUUID(),
		patientId,
		...data,
		createdAt: now,
		updatedAt: now,
	})
}

export async function deleteDiagnosis(db: AppDB, diagnosisId: string) {
	await db.delete(patientDiagnoses).where(eq(patientDiagnoses.id, diagnosisId))
}

export async function addSurgery(
	db: AppDB,
	patientId: string,
	data: { orderIndex: number; surgeryName: string },
) {
	const now = new Date()
	await db.insert(patientSurgeries).values({
		id: crypto.randomUUID(),
		patientId,
		...data,
		createdAt: now,
		updatedAt: now,
	})
}

export async function deleteSurgery(db: AppDB, surgeryId: string) {
	await db.delete(patientSurgeries).where(eq(patientSurgeries.id, surgeryId))
}

export async function addPhysician(
	db: AppDB,
	patientId: string,
	data: {
		orderIndex: number
		isPrimary?: boolean
		firstName?: string | null
		lastName?: string | null
		middleInitial?: string | null
		specialty?: string | null
		practiceGroup?: string | null
		npi?: string | null
		phone?: string | null
		fax?: string | null
		address?: string | null
	},
) {
	const now = new Date()
	await db.insert(patientPhysicians).values({
		id: crypto.randomUUID(),
		patientId,
		...data,
		createdAt: now,
		updatedAt: now,
	})
}

export async function deletePhysician(db: AppDB, physicianId: string) {
	await db
		.delete(patientPhysicians)
		.where(eq(patientPhysicians.id, physicianId))
}

export async function addTherapyEvaluation(
	db: AppDB,
	patientId: string,
	data: {
		evaluationDescription?: string | null
		locationName?: string | null
		evaluationDate?: string | null
	},
) {
	const now = new Date()
	await db.insert(therapyEvaluations).values({
		id: crypto.randomUUID(),
		patientId,
		...data,
		createdAt: now,
		updatedAt: now,
	})
}

export async function deleteTherapyEvaluation(db: AppDB, evaluationId: string) {
	await db
		.delete(therapyEvaluations)
		.where(eq(therapyEvaluations.id, evaluationId))
}

// ─── Intake Form ──────────────────────────────────────────────────────────────

// biome-ignore lint/suspicious/noExplicitAny: form draft data is loosely typed JSON
type AnySection = Record<string, any>

export async function getIntakeForm(db: AppDB, formId: string) {
	const result = await db
		.select()
		.from(intakeForms)
		.where(eq(intakeForms.id, formId))
		.limit(1)
	if (!result[0]) return null
	const row = result[0]
	return {
		id: row.id,
		patientId: row.patientId,
		signatureData: row.signatureData,
		signatureDate: row.signatureDate,
		status: row.status,
		assignedToUserId: row.assignedToUserId,
		draftData: row.draftData ? (JSON.parse(row.draftData) as AnySection) : null,
	}
}

export async function assignIntakeFormToUser(
	db: AppDB,
	formId: string,
	userId: string,
) {
	await db
		.update(intakeForms)
		.set({ assignedToUserId: userId, updatedAt: new Date() })
		.where(eq(intakeForms.id, formId))
}

export async function listAssignedIntakeForms(db: AppDB, userId: string) {
	return db
		.select({
			id: intakeForms.id,
			status: intakeForms.status,
			assignedToUserId: intakeForms.assignedToUserId,
			createdAt: intakeForms.createdAt,
			updatedAt: intakeForms.updatedAt,
		})
		.from(intakeForms)
		.where(eq(intakeForms.assignedToUserId, userId))
		.orderBy(intakeForms.updatedAt)
}

export async function listParentUsers(db: AppDB) {
	return db
		.select({ id: user.id, name: user.name, email: user.email })
		.from(user)
		.where(eq(user.role, 'role_parent'))
		.orderBy(user.name)
}

export async function listAllIntakeForms(db: AppDB) {
	return db
		.select({
			id: intakeForms.id,
			status: intakeForms.status,
			assignedToUserId: intakeForms.assignedToUserId,
			createdAt: intakeForms.createdAt,
			updatedAt: intakeForms.updatedAt,
		})
		.from(intakeForms)
		.orderBy(intakeForms.updatedAt)
}

export async function saveIntakeFormDraft(
	db: AppDB,
	formId: string,
	draftData: AnySection,
	signatureData?: string | null,
	signatureDate?: string | null,
	userId?: string | null,
	assignedToUserId?: string | null,
) {
	const now = new Date()
	const existing = await db
		.select({
			id: intakeForms.id,
			signatureData: intakeForms.signatureData,
			signatureDate: intakeForms.signatureDate,
		})
		.from(intakeForms)
		.where(eq(intakeForms.id, formId))
		.limit(1)

	const draftJson = JSON.stringify(draftData)
	if (existing[0]) {
		await db
			.update(intakeForms)
			.set({
				draftData: draftJson,
				signatureData:
					signatureData !== undefined
						? signatureData
						: existing[0].signatureData,
				signatureDate:
					signatureDate !== undefined
						? signatureDate
							? new Date(signatureDate)
							: null
						: existing[0].signatureDate,
				updatedAt: now,
			})
			.where(eq(intakeForms.id, formId))
	} else {
		await db.insert(intakeForms).values({
			id: formId,
			patientId: null,
			draftData: draftJson,
			signatureData: signatureData ?? null,
			signatureDate: signatureDate ? new Date(signatureDate) : null,
			status: 'draft',
			createdByUserId: userId ?? null,
			assignedToUserId: assignedToUserId ?? null,
			createdAt: now,
			updatedAt: now,
		})
	}
}

export async function completeIntakeFormAndCreatePatient(
	db: AppDB,
	formId: string,
) {
	const formResult = await db
		.select()
		.from(intakeForms)
		.where(eq(intakeForms.id, formId))
		.limit(1)
	if (!formResult[0]) throw new Error('Intake form not found')
	const form = formResult[0]
	const data = form.draftData ? (JSON.parse(form.draftData) as AnySection) : {}

	// Create the patient record
	const patient = await createPatient(db, {
		firstName: data.patient?.firstName ?? '',
		lastName: data.patient?.lastName ?? '',
		middleInitial: data.patient?.middleInitial ?? null,
		suffix: data.patient?.suffix ?? null,
		dateOfBirth: data.patient?.dateOfBirth ?? null,
		ssn: data.patient?.ssn ?? null,
		gender: data.patient?.gender ?? null,
		medicaidNumber: data.patient?.medicaidNumber ?? null,
		startOfCare: data.patient?.startOfCare
			? new Date(data.patient.startOfCare)
			: null,
		photoMediaConsent: data.patient?.photoMediaConsent ?? false,
		address: data.patient?.address ?? null,
		aptUnit: data.patient?.aptUnit ?? null,
		city: data.patient?.city ?? null,
		zipCode: data.patient?.zipCode ?? null,
		createdByUserId: form.createdByUserId ?? null,
	})

	const pid = patient.id
	const now = new Date()

	// Upsert one-to-one sections in parallel
	await Promise.all([
		data.feeding ? upsertPatientFeeding(db, pid, data.feeding) : null,
		data.medicalHistory
			? upsertPatientMedicalHistory(db, pid, data.medicalHistory)
			: null,
		data.immunizations
			? upsertPatientImmunizations(db, pid, data.immunizations)
			: null,
		data.hospitalInfo
			? upsertPatientHospitalInfo(db, pid, data.hospitalInfo)
			: null,
		data.insurance ? upsertPatientInsurance(db, pid, data.insurance) : null,
		data.referral
			? upsertReferral(db, pid, {
					...data.referral,
					dateOfReferral: data.referral.dateOfReferral
						? new Date(data.referral.dateOfReferral)
						: null,
					initialTourAndIntakeDate: data.referral.initialTourAndIntakeDate
						? new Date(data.referral.initialTourAndIntakeDate)
						: null,
				})
			: null,
		data.homeCare ? upsertHomeCareProvider(db, pid, data.homeCare) : null,
		data.dme ? upsertDmeProvider(db, pid, data.dme) : null,
		data.pharmacy ? upsertPatientPharmacy(db, pid, data.pharmacy) : null,
		data.socialServices
			? upsertSocialServicesProvider(db, pid, data.socialServices)
			: null,
	])

	// Insert list sections
	if (Array.isArray(data.medications)) {
		for (const m of data.medications) {
			await db.insert(patientMedications).values({
				id: crypto.randomUUID(),
				patientId: pid,
				medicationName: m.medicationName ?? '',
				dosage: m.dosage ?? null,
				frequency: m.frequency ?? null,
				prescribedBy: m.prescribedBy ?? null,
				createdAt: now,
				updatedAt: now,
			})
		}
	}
	if (Array.isArray(data.householdMembers)) {
		for (const m of data.householdMembers) {
			await db.insert(householdMembers).values({
				id: crypto.randomUUID(),
				patientId: pid,
				name: m.name ?? '',
				relationship: m.relationship ?? null,
				createdAt: now,
				updatedAt: now,
			})
		}
	}
	if (Array.isArray(data.guardians)) {
		for (const [i, g] of data.guardians.entries()) {
			await db.insert(guardians).values({
				id: crypto.randomUUID(),
				patientId: pid,
				orderIndex: g.orderIndex ?? i + 1,
				firstName: g.firstName ?? '',
				lastName: g.lastName ?? null,
				relationship: g.relationship ?? null,
				phone: g.phone ?? null,
				secondaryPhone: g.secondaryPhone ?? null,
				email: g.email ?? null,
				primaryLanguage: g.primaryLanguage ?? null,
				createdAt: now,
				updatedAt: now,
			})
		}
	}
	if (Array.isArray(data.releaseContacts)) {
		for (const c of data.releaseContacts) {
			await db.insert(releaseContacts).values({
				id: crypto.randomUUID(),
				patientId: pid,
				firstName: c.firstName ?? '',
				lastName: c.lastName ?? null,
				relationship: c.relationship ?? null,
				phone: c.phone ?? null,
				secondaryPhone: c.secondaryPhone ?? null,
				idOnFile: c.idOnFile ?? false,
				createdAt: now,
				updatedAt: now,
			})
		}
	}
	if (Array.isArray(data.allergies)) {
		for (const a of data.allergies) {
			await db.insert(patientAllergies).values({
				id: crypto.randomUUID(),
				patientId: pid,
				allergen: a.allergen ?? '',
				reaction: a.reaction ?? null,
				createdAt: now,
				updatedAt: now,
			})
		}
	}
	if (Array.isArray(data.diagnoses)) {
		for (const [i, d] of data.diagnoses.entries()) {
			await db.insert(patientDiagnoses).values({
				id: crypto.randomUUID(),
				patientId: pid,
				orderIndex: d.orderIndex ?? i + 1,
				diagnosisCode: d.diagnosisCode ?? null,
				description: d.description ?? null,
				createdAt: now,
				updatedAt: now,
			})
		}
	}
	if (Array.isArray(data.surgeries)) {
		for (const [i, s] of data.surgeries.entries()) {
			await db.insert(patientSurgeries).values({
				id: crypto.randomUUID(),
				patientId: pid,
				orderIndex: s.orderIndex ?? i + 1,
				surgeryName: s.surgeryName ?? '',
				createdAt: now,
				updatedAt: now,
			})
		}
	}
	if (Array.isArray(data.physicians)) {
		for (const [i, p] of data.physicians.entries()) {
			await db.insert(patientPhysicians).values({
				id: crypto.randomUUID(),
				patientId: pid,
				orderIndex: p.orderIndex ?? i + 1,
				isPrimary: p.isPrimary ?? false,
				firstName: p.firstName ?? null,
				lastName: p.lastName ?? null,
				middleInitial: p.middleInitial ?? null,
				specialty: p.specialty ?? null,
				practiceGroup: p.practiceGroup ?? null,
				npi: p.npi ?? null,
				phone: p.phone ?? null,
				fax: p.fax ?? null,
				address: p.address ?? null,
				createdAt: now,
				updatedAt: now,
			})
		}
	}
	if (Array.isArray(data.therapyEvaluations)) {
		for (const t of data.therapyEvaluations) {
			await db.insert(therapyEvaluations).values({
				id: crypto.randomUUID(),
				patientId: pid,
				evaluationDescription: t.evaluationDescription ?? null,
				locationName: t.locationName ?? null,
				evaluationDate: t.evaluationDate ?? null,
				createdAt: now,
				updatedAt: now,
			})
		}
	}

	// Mark form as completed and link to patient
	await db
		.update(intakeForms)
		.set({ patientId: pid, status: 'completed', updatedAt: now })
		.where(eq(intakeForms.id, formId))

	return { patientId: pid }
}
