import type { FormData } from './formTypes'

export interface FormStep {
	id: number
	title: string
	fields: (keyof FormData)[]
}

export const FORM_STEPS: FormStep[] = [
	{
		id: 1,
		title: 'Personal Information',
		fields: ['fullName', 'email', 'phone'],
	},
	{
		id: 2,
		title: 'Address Details',
		fields: ['streetAddress', 'city', 'postalCode'],
	},
	{
		id: 3,
		title: 'Additional Information',
		fields: ['dateOfBirth', 'emergencyContact'],
	},
	{
		id: 4,
		title: 'Signature',
		fields: ['signatureData', 'signatureDate'],
	},
]
