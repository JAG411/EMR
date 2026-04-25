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
	banned: integer('banned', { mode: 'boolean' }),
	banReason: text('ban_reason'),
	banExpires: integer('ban_expires', { mode: 'timestamp' }),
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
	impersonatedBy: text('impersonated_by'),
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

// ─── GenCare Intake Tables ───────────────────────────────────────────────────

export const patients = sqliteTable('patients', {
	id: text('id').primaryKey(),
	firstName: text('first_name').notNull(),
	lastName: text('last_name').notNull(),
	middleInitial: text('middle_initial'),
	suffix: text('suffix'),
	dateOfBirth: text('date_of_birth'),
	ssn: text('ssn'),
	gender: text('gender'),
	medicaidNumber: text('medicaid_number'),
	startOfCare: integer('start_of_care', { mode: 'timestamp' }),
	photoMediaConsent: integer('photo_media_consent', {
		mode: 'boolean',
	}).default(false),
	address: text('address'),
	aptUnit: text('apt_unit'),
	city: text('city'),
	zipCode: text('zip_code'),
	createdByUserId: text('created_by_user_id').references(() => user.id),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientFeeding = sqliteTable('patient_feeding', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	formula: text('formula'),
	route: text('route'),
	frequency: text('frequency'),
	breastfed: integer('breastfed', { mode: 'boolean' }).default(false),
	breastfedDuration: text('breastfed_duration'),
	formulaFed: integer('formula_fed', { mode: 'boolean' }).default(false),
	feedingOther: text('feeding_other'),
	sleepPatterns: text('sleep_patterns'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientMedicalHistory = sqliteTable('patient_medical_history', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	lastPcpVisit: text('last_pcp_visit'),
	pastMedicalHistory: text('past_medical_history'),
	bloodTransfusion: integer('blood_transfusion', { mode: 'boolean' }).default(
		false,
	),
	bloodTransfusionWhen: text('blood_transfusion_when'),
	bloodTransfusionWhere: text('blood_transfusion_where'),
	birthTermType: text('birth_term_type', { enum: ['full', 'premature'] }),
	birthWeeks: text('birth_weeks'),
	birthWeight: text('birth_weight'),
	birthHospital: text('birth_hospital'),
	birthProblems: text('birth_problems'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientImmunizations = sqliteTable('patient_immunizations', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	chickenPox: integer('chicken_pox', { mode: 'boolean' }).default(false),
	measles: integer('measles', { mode: 'boolean' }).default(false),
	hiv: integer('hiv', { mode: 'boolean' }).default(false),
	tuberculosis: integer('tuberculosis', { mode: 'boolean' }).default(false),
	other: text('other'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientMedications = sqliteTable('patient_medications', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	medicationName: text('medication_name').notNull(),
	dosage: text('dosage'),
	frequency: text('frequency'),
	prescribedBy: text('prescribed_by'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const householdMembers = sqliteTable('household_members', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	name: text('name').notNull(),
	relationship: text('relationship'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const guardians = sqliteTable('guardians', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	orderIndex: integer('order_index').notNull().default(1),
	firstName: text('first_name').notNull(),
	lastName: text('last_name'),
	relationship: text('relationship'),
	phone: text('phone'),
	secondaryPhone: text('secondary_phone'),
	email: text('email'),
	primaryLanguage: text('primary_language'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const releaseContacts = sqliteTable('release_contacts', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	firstName: text('first_name').notNull(),
	lastName: text('last_name'),
	relationship: text('relationship'),
	phone: text('phone'),
	secondaryPhone: text('secondary_phone'),
	idOnFile: integer('id_on_file', { mode: 'boolean' }).default(false),
	idFileKey: text('id_file_key'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientAllergies = sqliteTable('patient_allergies', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	allergen: text('allergen').notNull(),
	reaction: text('reaction'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientHospitalInfo = sqliteTable('patient_hospital_info', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	hospitalOfChoice: text('hospital_of_choice'),
	dnrOrder: integer('dnr_order', { mode: 'boolean' }).default(false),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientDiagnoses = sqliteTable('patient_diagnoses', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	orderIndex: integer('order_index').notNull().default(1),
	diagnosisCode: text('diagnosis_code'),
	description: text('description'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientSurgeries = sqliteTable('patient_surgeries', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	orderIndex: integer('order_index').notNull().default(1),
	surgeryName: text('surgery_name').notNull(),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientPhysicians = sqliteTable('patient_physicians', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	orderIndex: integer('order_index').notNull().default(1),
	isPrimary: integer('is_primary', { mode: 'boolean' }).default(false),
	firstName: text('first_name'),
	lastName: text('last_name'),
	middleInitial: text('middle_initial'),
	specialty: text('specialty'),
	practiceGroup: text('practice_group'),
	npi: text('npi'),
	phone: text('phone'),
	fax: text('fax'),
	address: text('address'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const therapyEvaluations = sqliteTable('therapy_evaluations', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	evaluationDescription: text('evaluation_description'),
	locationName: text('location_name'),
	evaluationDate: text('evaluation_date'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const homeCareProviders = sqliteTable('home_care_providers', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	providerName: text('provider_name'),
	phone: text('phone'),
	fax: text('fax'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const dmeProviders = sqliteTable('dme_providers', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	providerName: text('provider_name'),
	phone: text('phone'),
	fax: text('fax'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const patientPharmacies = sqliteTable('patient_pharmacies', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	pharmacyName: text('pharmacy_name'),
	phone: text('phone'),
	fax: text('fax'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const socialServicesProviders = sqliteTable(
	'social_services_providers',
	{
		id: text('id').primaryKey(),
		patientId: text('patient_id')
			.notNull()
			.references(() => patients.id),
		providerName: text('provider_name'),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`),
		updatedAt: integer('updated_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`),
	},
)

export const patientInsurance = sqliteTable('patient_insurance', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	primaryType: text('primary_type', { enum: ['medicaid', 'private'] }),
	primaryMedicaidNumber: text('primary_medicaid_number'),
	primaryProviderName: text('primary_provider_name'),
	secondaryProviderName: text('secondary_provider_name'),
	insuranceNotes: text('insurance_notes'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const referrals = sqliteTable('referrals', {
	id: text('id').primaryKey(),
	patientId: text('patient_id')
		.notNull()
		.references(() => patients.id),
	dateOfReferral: integer('date_of_referral', { mode: 'timestamp' }),
	status: text('status'),
	personCallingReferral: text('person_calling_referral'),
	referralPhone: text('referral_phone'),
	referralSource: text('referral_source'),
	otherSourceNotes: text('other_source_notes'),
	presentlyAtHospital: integer('presently_at_hospital', {
		mode: 'boolean',
	}).default(false),
	hospitalRoomUnit: text('hospital_room_unit'),
	transportNeeded: integer('transport_needed', { mode: 'boolean' }).default(
		false,
	),
	initialTourAndIntakeDate: integer('initial_tour_and_intake_date', {
		mode: 'timestamp',
	}),
	notes: text('notes'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

export const intakeForms = sqliteTable('intake_forms', {
	id: text('id').primaryKey(),
	patientId: text('patient_id').references(() => patients.id),
	draftData: text('draft_data'),
	signatureData: text('signature_data'),
	signatureDate: integer('signature_date', { mode: 'timestamp' }),
	status: text('status', { enum: ['incomplete', 'complete', 'archived'] })
		.notNull()
		.default('incomplete'),
	createdByUserId: text('created_by_user_id').references(() => user.id),
	assignedToUserId: text('assigned_to_user_id').references(() => user.id),
	lastNotifiedAt: integer('last_notified_at', { mode: 'timestamp' }),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
})

// ─── Intake Type Exports ──────────────────────────────────────────────────────

export type Patient = typeof patients.$inferSelect
export type PatientFeeding = typeof patientFeeding.$inferSelect
export type PatientMedicalHistory = typeof patientMedicalHistory.$inferSelect
export type PatientImmunizations = typeof patientImmunizations.$inferSelect
export type PatientMedication = typeof patientMedications.$inferSelect
export type HouseholdMember = typeof householdMembers.$inferSelect
export type Guardian = typeof guardians.$inferSelect
export type ReleaseContact = typeof releaseContacts.$inferSelect
export type PatientAllergy = typeof patientAllergies.$inferSelect
export type PatientHospitalInfo = typeof patientHospitalInfo.$inferSelect
export type PatientDiagnosis = typeof patientDiagnoses.$inferSelect
export type PatientSurgery = typeof patientSurgeries.$inferSelect
export type PatientPhysician = typeof patientPhysicians.$inferSelect
export type TherapyEvaluation = typeof therapyEvaluations.$inferSelect
export type HomeCareProvider = typeof homeCareProviders.$inferSelect
export type DmeProvider = typeof dmeProviders.$inferSelect
export type PatientPharmacy = typeof patientPharmacies.$inferSelect
export type SocialServicesProvider = typeof socialServicesProviders.$inferSelect
export type PatientInsurance = typeof patientInsurance.$inferSelect
export type Referral = typeof referrals.$inferSelect
export type IntakeForm = typeof intakeForms.$inferSelect


// Intake tour packet forms ──────────────────────────────────────────────────────

