// ─── Section Types (mirror the DB schema tables) ─────────────────────────────

export interface PatientCoreData {
	firstName: string
	lastName: string
	middleInitial?: string | null
	suffix?: string | null
	dateOfBirth?: string | null
	ssn?: string | null
	gender?: string | null
	medicaidNumber?: string | null
	startOfCare?: string | null // ISO date string
	photoMediaConsent?: boolean
	address?: string | null
	aptUnit?: string | null
	city?: string | null
	zipCode?: string | null
}

export interface FeedingData {
	formula?: string | null
	route?: string | null
	frequency?: string | null
	breastfed?: boolean
	breastfedDuration?: string | null
	formulaFed?: boolean
	feedingOther?: string | null
	sleepPatterns?: string | null
}

export interface MedicalHistoryData {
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

export interface ImmunizationsData {
	chickenPox?: boolean
	measles?: boolean
	hiv?: boolean
	tuberculosis?: boolean
	other?: string | null
	customImmunizations?: string | null
}

export interface MedicationEntry {
	id?: string // present when already saved
	medicationName: string
	dosage?: string | null
	frequency?: string | null
	prescribedBy?: string | null
}

export interface HouseholdMemberEntry {
	id?: string
	name: string
	relationship?: string | null
}

export interface GuardianEntry {
	id?: string
	orderIndex: number
	isPrimary?: boolean
	firstName: string
	lastName?: string | null
	relationship?: string | null
	phone?: string | null
	secondaryPhone?: string | null
	email?: string | null
	primaryLanguage?: string | null
}

export interface ReleaseContactEntry {
	id?: string
	firstName: string
	lastName?: string | null
	relationship?: string | null
	phone?: string | null
	secondaryPhone?: string | null
	idOnFile?: boolean
}

export interface AllergyEntry {
	id?: string
	allergen: string
	reaction?: string | null
}

export interface HospitalInfoData {
	hospitalOfChoice?: string | null
	dnrOrder?: boolean
}

export interface DiagnosisEntry {
	id?: string
	orderIndex: number
	diagnosisCode?: string | null
	description?: string | null
}

export interface SurgeryEntry {
	id?: string
	orderIndex: number
	surgeryName: string
}

export interface PhysicianEntry {
	id?: string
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
}

export interface TherapyEvaluationEntry {
	id?: string
	evaluationDescription?: string | null
	locationName?: string | null
	evaluationDate?: string | null
}

export interface HomeCareData {
	providerName?: string | null
	phone?: string | null
	fax?: string | null
}

export interface DmeData {
	providerName?: string | null
	phone?: string | null
	fax?: string | null
}

export interface PharmacyData {
	pharmacyName?: string | null
	phone?: string | null
	fax?: string | null
}

export interface SocialServicesData {
	providerName?: string | null
}

export interface InsuranceData {
	primaryType?: 'medicaid' | 'private' | null
	primaryMedicaidNumber?: string | null
	primaryProviderName?: string | null
	secondaryProviderName?: string | null
	insuranceNotes?: string | null
}

export interface ReferralData {
	dateOfReferral?: string | null // ISO date string
	status?: string | null
	personCallingReferral?: string | null
	referralPhone?: string | null
	referralSource?: string | null
	otherSourceNotes?: string | null
	presentlyAtHospital?: boolean
	hospitalRoomUnit?: string | null
	transportNeeded?: boolean
	initialTourAndIntakeDate?: string | null // ISO date string
	notes?: string | null
}

// ─── Top-level Intake Form ────────────────────────────────────────────────────

export interface IntakeFormData {
	// Identifies the patient record once created
	patientId?: string | null

	// Signature (stored in intake_forms table, not patient tables)
	signatureData?: string | null
	signatureDate?: string | null

	patient: PatientCoreData
	feeding: FeedingData
	medicalHistory: MedicalHistoryData
	immunizations: ImmunizationsData
	hospitalInfo: HospitalInfoData
	insurance: InsuranceData
	referral: ReferralData
	homeCare: HomeCareData
	dme: DmeData
	pharmacy: PharmacyData
	socialServices: SocialServicesData

	// One-to-many lists
	medications: MedicationEntry[]
	householdMembers: HouseholdMemberEntry[]
	guardians: GuardianEntry[]
	releaseContacts: ReleaseContactEntry[]
	allergies: AllergyEntry[]
	diagnoses: DiagnosisEntry[]
	surgeries: SurgeryEntry[]
	physicians: PhysicianEntry[]
	therapyEvaluations: TherapyEvaluationEntry[]
}

export type PartialIntakeFormData = {
	patientId?: string | null
	signatureData?: string | null
	signatureDate?: string | null
	patient?: Partial<PatientCoreData>
	feeding?: Partial<FeedingData>
	medicalHistory?: Partial<MedicalHistoryData>
	immunizations?: Partial<ImmunizationsData>
	hospitalInfo?: Partial<HospitalInfoData>
	insurance?: Partial<InsuranceData>
	referral?: Partial<ReferralData>
	homeCare?: Partial<HomeCareData>
	dme?: Partial<DmeData>
	pharmacy?: Partial<PharmacyData>
	socialServices?: Partial<SocialServicesData>
	medications?: MedicationEntry[]
	householdMembers?: HouseholdMemberEntry[]
	guardians?: GuardianEntry[]
	releaseContacts?: ReleaseContactEntry[]
	allergies?: AllergyEntry[]
	diagnoses?: DiagnosisEntry[]
	surgeries?: SurgeryEntry[]
	physicians?: PhysicianEntry[]
	therapyEvaluations?: TherapyEvaluationEntry[]
}
