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
		sections: ['medicalHistory', 'immunizations'],
	},
	{
		id: 3,
		title: 'Feeding & Development',
		sections: ['feeding'],
	},
	{
		id: 4,
		title: 'Medications',
		sections: ['medications'],
	},
	{
		id: 5,
		title: 'Household & Guardians',
		sections: ['householdMembers', 'guardians'],
	},
	{
		id: 6,
		title: 'Release Contacts',
		sections: ['releaseContacts'],
	},
	{
		id: 7,
		title: 'Providers',
		sections: ['homeCare', 'dme', 'pharmacy', 'socialServices'],
	},
	{
		id: 8,
		title: 'Physicians',
		sections: ['physicians'],
	},
	{
		id: 9,
		title: 'Diagnoses & Surgeries',
		sections: ['hospitalInfo', 'diagnoses', 'surgeries', 'allergies'],
	},
	{
		id: 10,
		title: 'Therapy',
		sections: ['therapyEvaluations'],
	},
	{
		id: 11,
		title: 'Insurance & Referral',
		sections: ['insurance', 'referral'],
	},
]
