export interface FormData {
	formId: string
	// Step 1
	fullName: string
	email: string
	phone: string
	// Step 2
	streetAddress: string
	city: string
	postalCode: string
	// Step 3
	dateOfBirth: string
	emergencyContact: string
	// Step 4
	signatureData: string
	signatureDate: string
	// Metadata
	status: 'draft' | 'completed'
}

export type PartialFormData = Partial<FormData> & { formId: string }
