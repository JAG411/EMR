import type { PartialIntakeFormData } from './formTypes'

const STORAGE_PREFIX = 'form_draft_'

export const formStorage = {
	save: (formId: string, data: PartialIntakeFormData): void => {
		try {
			localStorage.setItem(`${STORAGE_PREFIX}${formId}`, JSON.stringify(data))
		} catch (error) {
			console.error('Error saving to localStorage:', error)
		}
	},

	load: (formId: string): PartialIntakeFormData | null => {
		try {
			const data = localStorage.getItem(`${STORAGE_PREFIX}${formId}`)
			return data ? JSON.parse(data) : null
		} catch (error) {
			console.error('Error loading from localStorage:', error)
			return null
		}
	},

	clear: (formId: string): void => {
		try {
			localStorage.removeItem(`${STORAGE_PREFIX}${formId}`)
		} catch (error) {
			console.error('Error clearing localStorage:', error)
		}
	},

	// localStorage takes precedence over server data
	merge: (
		formId: string,
		serverData: PartialIntakeFormData,
	): PartialIntakeFormData => {
		const localData = formStorage.load(formId)
		return localData ? { ...serverData, ...localData } : serverData
	},
}
