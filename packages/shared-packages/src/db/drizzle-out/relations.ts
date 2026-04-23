// biome-ignore lint/correctness/noUnusedImports: <TODO: Remove this once we have a real relations>
import { relations } from 'drizzle-orm/relations'
import {
	account,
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
	permission,
	referrals,
	releaseContacts,
	role,
	rolePermission,
	session,
	socialServicesProviders,
	therapyEvaluations,
	user,
} from './schema'

export const userRelations = relations(user, ({ many, one }) => ({
	sessions: many(session),
	accounts: many(account),
	role: one(role, { fields: [user.role], references: [role.id] }),
	patients: many(patients),
	assignedIntakeForms: many(intakeForms, {
		relationName: 'intakeFormAssignedTo',
	}),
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

// ─── Patient Relations ────────────────────────────────────────────────────────

export const patientsRelations = relations(patients, ({ one, many }) => ({
	createdByUser: one(user, {
		fields: [patients.createdByUserId],
		references: [user.id],
	}),
	feeding: one(patientFeeding, {
		fields: [patients.id],
		references: [patientFeeding.patientId],
	}),
	medicalHistory: one(patientMedicalHistory, {
		fields: [patients.id],
		references: [patientMedicalHistory.patientId],
	}),
	immunizations: one(patientImmunizations, {
		fields: [patients.id],
		references: [patientImmunizations.patientId],
	}),
	hospitalInfo: one(patientHospitalInfo, {
		fields: [patients.id],
		references: [patientHospitalInfo.patientId],
	}),
	homeCareProvider: one(homeCareProviders, {
		fields: [patients.id],
		references: [homeCareProviders.patientId],
	}),
	dmeProvider: one(dmeProviders, {
		fields: [patients.id],
		references: [dmeProviders.patientId],
	}),
	pharmacy: one(patientPharmacies, {
		fields: [patients.id],
		references: [patientPharmacies.patientId],
	}),
	socialServicesProvider: one(socialServicesProviders, {
		fields: [patients.id],
		references: [socialServicesProviders.patientId],
	}),
	insurance: one(patientInsurance, {
		fields: [patients.id],
		references: [patientInsurance.patientId],
	}),
	referral: one(referrals, {
		fields: [patients.id],
		references: [referrals.patientId],
	}),
	medications: many(patientMedications),
	householdMembers: many(householdMembers),
	guardians: many(guardians),
	releaseContacts: many(releaseContacts),
	allergies: many(patientAllergies),
	diagnoses: many(patientDiagnoses),
	surgeries: many(patientSurgeries),
	physicians: many(patientPhysicians),
	therapyEvaluations: many(therapyEvaluations),
	intakeForm: one(intakeForms, {
		fields: [patients.id],
		references: [intakeForms.patientId],
	}),
}))

export const patientFeedingRelations = relations(patientFeeding, ({ one }) => ({
	patient: one(patients, {
		fields: [patientFeeding.patientId],
		references: [patients.id],
	}),
}))

export const patientMedicalHistoryRelations = relations(
	patientMedicalHistory,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientMedicalHistory.patientId],
			references: [patients.id],
		}),
	}),
)

export const patientImmunizationsRelations = relations(
	patientImmunizations,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientImmunizations.patientId],
			references: [patients.id],
		}),
	}),
)

export const patientMedicationsRelations = relations(
	patientMedications,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientMedications.patientId],
			references: [patients.id],
		}),
	}),
)

export const householdMembersRelations = relations(
	householdMembers,
	({ one }) => ({
		patient: one(patients, {
			fields: [householdMembers.patientId],
			references: [patients.id],
		}),
	}),
)

export const guardiansRelations = relations(guardians, ({ one }) => ({
	patient: one(patients, {
		fields: [guardians.patientId],
		references: [patients.id],
	}),
}))

export const releaseContactsRelations = relations(
	releaseContacts,
	({ one }) => ({
		patient: one(patients, {
			fields: [releaseContacts.patientId],
			references: [patients.id],
		}),
	}),
)

export const patientAllergiesRelations = relations(
	patientAllergies,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientAllergies.patientId],
			references: [patients.id],
		}),
	}),
)

export const patientHospitalInfoRelations = relations(
	patientHospitalInfo,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientHospitalInfo.patientId],
			references: [patients.id],
		}),
	}),
)

export const patientDiagnosesRelations = relations(
	patientDiagnoses,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientDiagnoses.patientId],
			references: [patients.id],
		}),
	}),
)

export const patientSurgeriesRelations = relations(
	patientSurgeries,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientSurgeries.patientId],
			references: [patients.id],
		}),
	}),
)

export const patientPhysiciansRelations = relations(
	patientPhysicians,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientPhysicians.patientId],
			references: [patients.id],
		}),
	}),
)

export const therapyEvaluationsRelations = relations(
	therapyEvaluations,
	({ one }) => ({
		patient: one(patients, {
			fields: [therapyEvaluations.patientId],
			references: [patients.id],
		}),
	}),
)

export const homeCareProvidersRelations = relations(
	homeCareProviders,
	({ one }) => ({
		patient: one(patients, {
			fields: [homeCareProviders.patientId],
			references: [patients.id],
		}),
	}),
)

export const dmeProvidersRelations = relations(dmeProviders, ({ one }) => ({
	patient: one(patients, {
		fields: [dmeProviders.patientId],
		references: [patients.id],
	}),
}))

export const patientPharmaciesRelations = relations(
	patientPharmacies,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientPharmacies.patientId],
			references: [patients.id],
		}),
	}),
)

export const socialServicesProvidersRelations = relations(
	socialServicesProviders,
	({ one }) => ({
		patient: one(patients, {
			fields: [socialServicesProviders.patientId],
			references: [patients.id],
		}),
	}),
)

export const patientInsuranceRelations = relations(
	patientInsurance,
	({ one }) => ({
		patient: one(patients, {
			fields: [patientInsurance.patientId],
			references: [patients.id],
		}),
	}),
)

export const referralsRelations = relations(referrals, ({ one }) => ({
	patient: one(patients, {
		fields: [referrals.patientId],
		references: [patients.id],
	}),
}))

export const intakeFormsRelations = relations(intakeForms, ({ one }) => ({
	patient: one(patients, {
		fields: [intakeForms.patientId],
		references: [patients.id],
	}),
	createdByUser: one(user, {
		fields: [intakeForms.createdByUserId],
		references: [user.id],
		relationName: 'intakeFormCreatedBy',
	}),
	assignedToUser: one(user, {
		fields: [intakeForms.assignedToUserId],
		references: [user.id],
		relationName: 'intakeFormAssignedTo',
	}),
}))
