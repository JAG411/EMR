import z from 'zod/v4'

// ─── Reusable patterns ────────────────────────────────────────────────────────

const nameRegex = /^[a-zA-Z]+$/
const phoneRegex = /^$|^\+?[\d\s()\-.]{7,20}$/
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// ─── Schemas ──────────────────────────────────────────────────────────────────

const PatientIntakeFormSchema = z.object({
	firstName: z
		.string()
		.min(1, { error: 'First name is required' })
		.regex(nameRegex, { error: 'Must contain letters only' }),
	lastName: z
		.string()
		.min(1, { error: 'Last name is required' })
		.regex(nameRegex, { error: 'Must contain letters only' }),
	middleInitial: z
		.string()
		.min(1, { error: 'Middle initial is required' })
		.max(1, { error: 'Middle initial must be a single character' })
		.regex(/^[a-zA-Z]$/, { error: 'Must contain letters only' }),
	suffix: z
		.string()
		.min(1, { error: 'Suffix is required' })
		.regex(/^[a-zA-Z.]+$/, { error: 'Must contain letters only' }),
	dateOfBirth: z
		.string()
		.min(1, { error: 'Date of birth is required' })
		.regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Invalid date' }),
	ssn: z
		.string()
		.min(1, { error: 'SSN is required' })
		.regex(/^\d{3}-\d{2}-\d{4}$/, {
			error: 'SSN must be in XXX-XX-XXXX format',
		}),
	gender: z.string().min(1, { error: 'Gender is required' }),
	medicaidNumber: z
		.string()
		.min(1, { error: 'Medicaid number is required' })
		.regex(/^[a-zA-Z0-9]+$/, { error: 'Medicaid number must be alphanumeric' }),
	startOfCare: z
		.string()
		.min(1, { error: 'Start of care date is required' })
		.regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Invalid date' }),
	photoMediaConsent: z.boolean(),
	address: z.string().min(1, { error: 'Address is required' }),
	aptUnit: z.string(),
	city: z
		.string()
		.min(1, { error: 'City is required' })
		.regex(/^[a-zA-Z\s'-]+$/, { error: 'Must contain letters only' }),
	zipCode: z
		.string()
		.min(1, { error: 'ZIP code is required' })
		.regex(/^\d{5}(-\d{4})?$/, {
			error: 'Must be a valid ZIP code (e.g. 12345 or 12345-6789)',
		}),
})

const MedicalHistorySchema = z.object({
	lastPcpVisit: z
		.string()
		.min(1, { error: 'Last PCP visit date is required' })
		.regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Invalid date' }),
	pastMedicalHistory: z
		.string()
		.min(1, { error: 'Past medical history is required' }),
	bloodTransfusion: z.boolean(),
	bloodTransfusionWhen: z.string(),
	bloodTransfusionWhere: z.string(),
	birthTermType: z.enum(['full', 'premature']).nullable(),
	birthWeeks: z
		.string()
		.min(1, { error: 'Birth weeks is required' })
		.regex(/^\d+(\.\d+)?$/, { error: 'Must be a number' }),
	birthWeight: z
		.string()
		.min(1, { error: 'Birth weight is required' })
		.regex(/^\d+(\.\d+)?$/, { error: 'Must be a number' }),
	birthHospital: z.string().min(1, { error: 'Birth hospital is required' }),
	birthProblems: z.string(),
})

const ImmunizationsSchema = z.object({
	chickenPox: z.boolean(),
	measles: z.boolean(),
	hiv: z.boolean(),
	tuberculosis: z.boolean(),
	other: z.string(),
})

const MedicationEntrySchema = z.object({
	medicationName: z.string().min(1, { error: 'Medication name is required' }),
	dosage: z.string().min(1, { error: 'Dosage is required' }),
	frequency: z.string().min(1, { error: 'Frequency is required' }),
	prescribedBy: z.string().min(1, { error: 'Prescriber is required' }),
})

const HouseholdMemberEntrySchema = z.object({
	name: z.string().min(1, { error: 'Name is required' }),
	relationship: z.string().min(1, { error: 'Relationship is required' }),
})

const FeedingDataSchema = z.object({
	formula: z.string().min(1, { error: 'Formula is required' }),
	route: z.string().min(1, { error: 'Route is required' }),
	frequency: z.string().min(1, { error: 'Frequency is required' }),
	breastfed: z.boolean(),
	breastfedDuration: z.string(),
	formulaFed: z.boolean(),
	feedingOther: z.string(),
	sleepPatterns: z.string().min(1, { error: 'Sleep patterns is required' }),
})

const GuardianEntrySchema = z.object({
	isPrimary: z.boolean(),
	firstName: z
		.string()
		.min(1, { error: 'First name is required' })
		.regex(nameRegex, { error: 'Must contain letters only' }),
	lastName: z
		.string()
		.min(1, { error: 'Last name is required' })
		.regex(nameRegex, { error: 'Must contain letters only' }),
	relationship: z.string().min(1, { error: 'Relationship is required' }),
	phone: z
		.string()
		.min(1, { error: 'Phone is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid phone number' }),
	secondaryPhone: z
		.string()
		.regex(phoneRegex, { error: 'Must be a valid phone number' })
		.nullable(),
	email: z
		.string()
		.min(1, { error: 'Email is required' })
		.regex(emailRegex, { error: 'Must be a valid email address' }),
	primaryLanguage: z.string().min(1, { error: 'Primary language is required' }),
})

const ReleaseContactEntrySchema = z.object({
	firstName: z
		.string()
		.min(1, { error: 'First name is required' })
		.regex(nameRegex, { error: 'Must contain letters only' }),
	lastName: z
		.string()
		.min(1, { error: 'Last name is required' })
		.regex(nameRegex, { error: 'Must contain letters only' }),
	relationship: z.string().min(1, { error: 'Relationship is required' }),
	phone: z
		.string()
		.min(1, { error: 'Phone is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid phone number' }),
	secondaryPhone: z
		.string()
		.regex(phoneRegex, { error: 'Must be a valid phone number' })
		.nullable(),
	idOnFile: z.boolean(),
	idFileKey: z.string().nullable(),
})

const AllergyEntrySchema = z.object({
	allergen: z.string().min(1, { error: 'Allergen is required' }),
	reaction: z.string().min(1, { error: 'Reaction is required' }),
})

const HospitalInfoEntrySchema = z.object({
	hospitalOfChoice: z
		.string()
		.min(1, { error: 'Hospital of choice is required' }),
	dnrOrder: z.boolean(),
})

const DiagnosisEntrySchema = z.object({
	diagnosisCode: z.string().min(1, { error: 'Diagnosis code is required' }),
	description: z.string().min(1, { error: 'Description is required' }),
})

const SurgeryEntrySchema = z.object({
	surgeryName: z.string().min(1, { error: 'Surgery name is required' }),
})

const PhysicianEntrySchema = z.object({
	firstName: z
		.string()
		.min(1, { error: 'First name is required' })
		.regex(nameRegex, { error: 'Must contain letters only' }),
	middleInitial: z
		.string()
		.max(1, { error: 'Middle initial must be a single character' })
		.regex(/^$|^[a-zA-Z]$/, { error: 'Must contain letters only' })
		.nullable(),
	lastName: z
		.string()
		.min(1, { error: 'Last name is required' })
		.regex(nameRegex, { error: 'Must contain letters only' }),
	isPrimary: z.boolean(),
	phone: z
		.string()
		.min(1, { error: 'Phone is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid phone number' }),
	specialty: z.string().min(1, { error: 'Specialty is required' }),
	fax: z
		.string()
		.min(1, { error: 'Fax is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid fax number' }),
	npi: z
		.string()
		.min(1, { error: 'NPI is required' })
		.regex(/^\d{10}$/, { error: 'NPI must be exactly 10 digits' }),
	practiceGroup: z.string().min(1, { error: 'Practice group is required' }),
	address: z.string().min(1, { error: 'Address is required' }),
})

const TherapyEvaluationEntrySchema = z.object({
	evaluationDescription: z
		.string()
		.min(1, { error: 'Description is required' }),
	locationName: z.string().min(1, { error: 'Location is required' }),
	evaluationDate: z
		.string()
		.min(1, { error: 'Date is required' })
		.regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Invalid date' }),
})

const HomeCareEntrySchema = z.object({
	providerName: z.string().min(1, { error: 'Provider name is required' }),
	phone: z
		.string()
		.min(1, { error: 'Phone is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid phone number' }),
	fax: z
		.string()
		.min(1, { error: 'Fax is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid fax number' }),
})

const DmeEntrySchema = z.object({
	providerName: z.string().min(1, { error: 'Provider name is required' }),
	phone: z
		.string()
		.min(1, { error: 'Phone is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid phone number' }),
	fax: z
		.string()
		.min(1, { error: 'Fax is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid fax number' }),
})

const PhramacyEntrySchema = z.object({
	pharmacyName: z.string().min(1, { error: 'Pharmacy name is required' }),
	phone: z
		.string()
		.min(1, { error: 'Phone is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid phone number' }),
	fax: z
		.string()
		.min(1, { error: 'Fax is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid fax number' }),
})

const SocialServiceEntrySchema = z.object({
	providerName: z.string().min(1, { error: 'Provider name is required' }),
})

const InsuranceEntrySchema = z.object({
	primaryType: z.enum(['medicaid', 'private']).nullable(),
	primaryMedicaidNumber: z
		.string()
		.min(1, { error: 'Medicaid number is required' })
		.regex(/^[a-zA-Z0-9]+$/, { error: 'Medicaid number must be alphanumeric' }),
	primaryProviderName: z
		.string()
		.min(1, { error: 'Primary provider name is required' }),
	secondaryProviderName: z.string(),
	insuranceNotes: z.string(),
})

const ReferralEntrySchema = z.object({
	dateOfReferral: z
		.string()
		.min(1, { error: 'Date of referral is required' })
		.regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Invalid date' }),
	status: z.string().min(1, { error: 'Status is required' }),
	personCallingReferral: z
		.string()
		.min(1, { error: 'Person calling referral is required' }),
	referralPhone: z
		.string()
		.min(1, { error: 'Phone is required' })
		.regex(/^\+?[\d\s()\-.]{7,20}$/, { error: 'Must be a valid phone number' }),
	referralSource: z.string().min(1, { error: 'Referral source is required' }),
	initialTourAndIntakeDate: z
		.string()
		.min(1, { error: 'Initial tour and intake date is required' })
		.regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Invalid date' }),
	presentlyAtHospital: z.boolean(),
	hospitalRoomUnit: z.string(),
	transportNeeded: z.boolean(),
	otherSourceNotes: z.string(),
	notes: z.string(),
})

export const IntakeFormSchema = z.object({
	signatureData: z.string().nullable(),
	signatureDate: z.string().nullable(),
	patient: PatientIntakeFormSchema,
	medicalHistory: MedicalHistorySchema,
	immunizations: ImmunizationsSchema,
	medications: z.array(MedicationEntrySchema),
	householdMembers: z.array(HouseholdMemberEntrySchema),
	guardians: z.array(GuardianEntrySchema),
	feeding: FeedingDataSchema,
	releaseContacts: z.array(ReleaseContactEntrySchema),
	allergies: z.array(AllergyEntrySchema),
	hospitalInfo: HospitalInfoEntrySchema,
	diagnoses: z.array(DiagnosisEntrySchema),
	surgeries: z.array(SurgeryEntrySchema),
	physicians: z.array(PhysicianEntrySchema),
	therapyEvaluations: z.array(TherapyEvaluationEntrySchema),
	homeCare: HomeCareEntrySchema,
	dme: DmeEntrySchema,
	pharmacy: PhramacyEntrySchema,
	socialServices: SocialServiceEntrySchema,
	insurance: InsuranceEntrySchema,
	referral: ReferralEntrySchema,
})
