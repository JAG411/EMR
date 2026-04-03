import type { PartialIntakeFormData } from './formTypes'

export interface FormStep {
	id: number
	title: string
	sections: (keyof PartialIntakeFormData)[]
}

export const FORM_STEPS: FormStep[] = [
	{
		id: 1,
		title: 'Patient Information',
		sections: ['patient'],
	},
	{
		id: 2,
		title: 'Medical History',
		sections: [
			'medicalHistory',
			'immunizations',
			'feeding',
			'hospitalInfo',
			'diagnoses',
			'surgeries',
			'allergies',
			'medications',
			'therapyEvaluations',
		],
	},
	{
		id: 3,
		title: 'Contacts & Care Network',
		sections: [
			'householdMembers',
			'guardians',
			'releaseContacts',
			'physicians',
			'homeCare',
			'dme',
			'pharmacy',
			'socialServices',
		],
	},
	{
		id: 4,
		title: 'Insurance & Referral',
		sections: ['insurance', 'referral'],
	},
]
