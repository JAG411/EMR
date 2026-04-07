import z from "zod/v4";

const PatientIntakeFormSchema = z.object({
    firstName: z.string().min(1, {error:"First name is required"}).regex(/^[a-z]+$/, {error:"Must contain letters only"}),
    lastName: z.string().min(1, {error:"Last name is required"}).regex(/^[a-z]+$/, {error:"Must contain letters only"}),
    middleInitial: z.string(),
    suffix: z.string(),
    dateOfBirth: z.string(),
    ssn: z.string(),
    gender: z.string(),
    medicaidNumber: z.string(),
    startOfCare: z.string(),
    photoMediaConsent: z.boolean(),
    address: z.string(),
    aptUnit: z.string(),
    city: z.string(),
    zipCode: z.string(),
})

const MedicalHistorySchema = z.object({
    lastPcpVisit: z.string(),
    pastMedicalHistory: z.string(),
    bloodTransfusion: z.boolean(),
    bloodTransfusionWhen: z.string(),
    bloodTransfusionWhere: z.string(),
    birthTermType: z.enum(['full', 'premature']).nullable(),
    birthWeeks: z.string(),
    birthWeight: z.string(),
    birthHospital: z.string(),
    birthProblems: z.string()
})

const ImmunizationsSchema = z.object({
    chickenPox: z.boolean(),
    measles: z.boolean(),
    hiv: z.boolean(),
    tuberculosis: z.boolean(),
    other: z.string(),
})

const MedicationEntrySchema = z.object({
    medicationName: z.string(),
    dosage: z.string(),
    frequency: z.string(),
    prescribedBy: z.string()
})

const HouseholdMemberEntrySchema = z.object({
    name: z.string(),
    relationship: z.string(),
})

const FeedingDataSchema = z.object({
    formula: z.string(),
    route: z.string(),
    frequency: z.string(),
    breastfed: z.boolean(),
    breastfedDuration: z.string(),
    formulaFed: z.boolean(),
    feedingOther: z.string(),
    sleepPatterns: z.string()
})

const GuardianEntrySchema = z.object({
    isPrimary: z.boolean(),
    firstName: z.string(),
    lastName: z.string(),
    relationship: z.string(),
    phone: z.string(),
    secondaryPhone: z.string().nullable(),
    email: z.string(),
    primaryLanguage: z.string()
})

const ReleaseContactEntrySchema = z.object({
    firstName: z.string(),
    lastName: z.string(),
    relationship: z.string(),
    phone: z.string(),
    secondaryPhone: z.string().nullable(),
    idOnFile: z.boolean()
})

const AllergyEntrySchema = z.object({
    allergen: z.string(),
    reaction: z.string(),
})

const HospitalInfoEntrySchema = z.object({
    hospitalOfChoice: z.string(),
    dnrOrder: z.boolean()
})

const DiagnosisEntrySchema = z.object({
    diagnosisCode: z.string(),
    description: z.string(),
})

const SurgeryEntrySchema = z.object({
    surgeryName: z.string(),
})

const PhysicianEntrySchema = z.object({
    firstName: z.string(),
    middleInitial: z.string().nullable(),
    lastName: z.string(),
    isPrimary: z.boolean(),
    phone: z.string(),
    specialty: z.string(),
    fax: z.string(),
    npi: z.string(),
    practiceGroup: z.string(),
    address: z.string(),
})

const TherapyEvaluationEntrySchema = z.object({
    evaluationDescription: z.string(),
    locationName: z.string(),
    evaluationDate: z.string(),
})

const HomeCareEntrySchema = z.object({
    providerName: z.string(),
    phone: z.string(),
    fax: z.string(),
})

const DmeEntrySchema = z.object({
    providerName: z.string(),
    phone: z.string(),
    fax: z.string(),
})

const PhramacyEntrySchema = z.object({
    pharmacyName: z.string(),
    phone: z.string(),
    fax: z.string(),
})

const SocialServiceEntrySchema = z.object({
    providerName: z.string(),
})

const InsuranceEntrySchema = z.object({
    primaryType: z.enum(['medicaid', 'private']).nullable(),
    primaryMedicaidNumber: z.string(),
    primaryProviderName: z.string(),
    secondaryProviderName: z.string(),
    insuranceNotes: z.string(),
})

const ReferralEntrySchema = z.object({
    dateOfReferral: z.string(),
    status: z.string(),
    personCallingReferral: z.string(),
    referralPhone: z.string(),
    referralSource: z.string(),
    initialTourAndIntakeDate: z.string(),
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