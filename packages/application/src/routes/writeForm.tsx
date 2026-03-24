import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { getDB } from '@start-concepts/shared-packages/database'
import {
	completeFormSubmission,
	getFormSubmission,
	upsertFormSubmission,
} from '@start-concepts/shared-packages/db/forms'
import { writeForm } from '@start-concepts/shared-packages/permissions/forms'
import { useForm } from '@tanstack/react-form'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { FormNavigation } from '../components/FormNavigation'
import { SignatureCanvas } from '../components/SignatureCanvas'
import { FORM_STEPS } from '../lib/formSteps'
import { formStorage } from '../lib/formStorage'
import type { FormData } from '../lib/formTypes'
import { authMiddleware } from '../middleware/auth'

// ─── Server functions ────────────────────────────────────────────────────────

const checkAuthAndPermission = createServerFn()
	.middleware([authMiddleware])
	.handler(async () => {
		const auth = getAuth(env.DB)
		const session = await auth.api.getSession({ headers: getRequestHeaders() })
		const db = getDB(env.DB)
		const canWrite = await writeForm(db, session?.user ?? null)
		if (!canWrite) throw redirect({ to: '/dashboard' })
		return { authenticated: true }
	})

const loadFormFn = createServerFn({ method: 'GET' })
	.middleware([authMiddleware])
	.inputValidator((d: { formId: string }) => d)
	.handler(async ({ data }) => {
		return getFormSubmission(getDB(env.DB), data.formId)
	})

const saveFormFn = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.inputValidator(
		(d: {
			formId: string
			fullName?: string
			email?: string
			phone?: string
			streetAddress?: string
			city?: string
			postalCode?: string
			dateOfBirth?: string
			emergencyContact?: string
			signatureData?: string
			signatureDate?: string
		}) => d,
	)
	.handler(async ({ data }) => {
		return upsertFormSubmission(getDB(env.DB), data)
	})

const completeFormFn = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.inputValidator((d: { formId: string }) => d)
	.handler(async ({ data }) => {
		return completeFormSubmission(getDB(env.DB), data.formId)
	})

// ─── Route ───────────────────────────────────────────────────────────────────

export const Route = createFileRoute('/writeForm')({
	validateSearch: (search: Record<string, unknown>) => ({
		formId: search.formId as string | undefined,
	}),
	beforeLoad: async () => {
		await checkAuthAndPermission()
	},
	loader: async ({ location }) => {
		const { formId } = location.search as { formId?: string }
		if (!formId) return null
		return loadFormFn({ data: { formId } })
	},
	component: RouteComponent,
})

// ─── Component ───────────────────────────────────────────────────────────────

const inputClass =
	'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-600 dark:bg-zinc-800 dark:text-white'

const labelClass = 'block text-sm font-medium text-zinc-700 dark:text-zinc-300'

function FormField({
	label,
	children,
}: {
	label: string
	children: React.ReactNode
}) {
	return (
		<div className="space-y-1">
			<p className={labelClass}>{label} *</p>
			{children}
		</div>
	)
}

function RouteComponent() {
	const { formId } = Route.useSearch()
	const serverData = Route.useLoaderData()
	const navigate = useNavigate()
	const [currentStep, setCurrentStep] = useState(1)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [formValues, setFormValues] = useState<FormData>({
		formId: formId ?? '',
		fullName: '',
		email: '',
		phone: '',
		streetAddress: '',
		city: '',
		postalCode: '',
		dateOfBirth: '',
		emergencyContact: '',
		signatureData: '',
		signatureDate: '',
		status: 'draft',
	})
	const initializedRef = useRef(false)

	// Generate a formId if none is in the URL
	useEffect(() => {
		if (!formId) {
			navigate({
				to: '/writeForm',
				search: { formId: crypto.randomUUID() },
				replace: true,
			})
		}
	}, [formId, navigate])

	const form = useForm({
		defaultValues: {
			formId: formId ?? '',
			fullName: '',
			email: '',
			phone: '',
			streetAddress: '',
			city: '',
			postalCode: '',
			dateOfBirth: '',
			emergencyContact: '',
			signatureData: '',
			signatureDate: '',
			status: 'draft' as 'draft' | 'completed',
		} satisfies FormData,
		onSubmit: async ({ value }) => {
			if (!formId) return
			setIsSubmitting(true)
			try {
				await saveFormFn({ data: value })
				await completeFormFn({ data: { formId } })
				formStorage.clear(formId)
				toast.success('Form submitted successfully!')
				navigate({ to: '/dashboard' })
			} catch (error) {
				console.error('Submission error:', error)
				toast.error('Error submitting form. Please try again.')
			} finally {
				setIsSubmitting(false)
			}
		},
	})

	// Merge server data + localStorage into the form on first mount
	useEffect(() => {
		if (!formId || initializedRef.current) return
		initializedRef.current = true
		const merged = formStorage.merge(formId, {
			formId,
			fullName: serverData?.fullName ?? undefined,
			email: serverData?.email ?? undefined,
			phone: serverData?.phone ?? undefined,
			streetAddress: serverData?.streetAddress ?? undefined,
			city: serverData?.city ?? undefined,
			postalCode: serverData?.postalCode ?? undefined,
			dateOfBirth: serverData?.dateOfBirth ?? undefined,
			emergencyContact: serverData?.emergencyContact ?? undefined,
			signatureData: serverData?.signatureData ?? undefined,
			signatureDate: serverData?.signatureDate ?? undefined,
			status: serverData?.status ?? undefined,
		})
		for (const [key, val] of Object.entries(merged)) {
			if (key !== 'formId' && val != null) {
				form.setFieldValue(key as keyof FormData, val as string)
			}
		}
	}, [formId, serverData, form.setFieldValue])

	// Auto-save + keep formValues in sync so canProceed re-evaluates on change
	useEffect(() => {
		if (!formId) return
		return form.baseStore.subscribe(({ currentVal }) => {
			setFormValues(currentVal.values)
			formStorage.save(formId, currentVal.values)
		})
	}, [form.baseStore, formId])

	const canProceed = () => {
		const stepConfig = FORM_STEPS[currentStep - 1]
		return stepConfig.fields.every(field => {
			const val = formValues[field]
			return val && String(val).trim() !== ''
		})
	}

	if (!formId) return null

	return (
		<div className="max-w-2xl mx-auto p-6">
			<h1 className="text-2xl font-semibold mb-1">Multi-Step Form</h1>
			<p className="mb-6 text-sm text-zinc-500">Form ID: {formId}</p>

			<FormNavigation
				currentStep={currentStep}
				onStepChange={setCurrentStep}
				canProceed={canProceed()}
				isSubmitting={isSubmitting}
			/>

			<form
				onSubmit={e => {
					e.preventDefault()
					e.stopPropagation()
					form.handleSubmit()
				}}
				className="space-y-5 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
			>
				{/* Step 1 – Personal Information */}
				{currentStep === 1 && (
					<>
						<h2 className="text-lg font-semibold">Personal Information</h2>

						<form.Field name="fullName">
							{field => (
								<FormField label="Full Name">
									<input
										id={field.name}
										type="text"
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</FormField>
							)}
						</form.Field>

						<form.Field name="email">
							{field => (
								<FormField label="Email Address">
									<input
										id={field.name}
										type="email"
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</FormField>
							)}
						</form.Field>

						<form.Field name="phone">
							{field => (
								<FormField label="Phone Number">
									<input
										id={field.name}
										type="tel"
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</FormField>
							)}
						</form.Field>
					</>
				)}

				{/* Step 2 – Address Details */}
				{currentStep === 2 && (
					<>
						<h2 className="text-lg font-semibold">Address Details</h2>

						<form.Field name="streetAddress">
							{field => (
								<FormField label="Street Address">
									<input
										id={field.name}
										type="text"
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</FormField>
							)}
						</form.Field>

						<form.Field name="city">
							{field => (
								<FormField label="City">
									<input
										id={field.name}
										type="text"
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</FormField>
							)}
						</form.Field>

						<form.Field name="postalCode">
							{field => (
								<FormField label="Postal Code">
									<input
										id={field.name}
										type="text"
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</FormField>
							)}
						</form.Field>
					</>
				)}

				{/* Step 3 – Additional Information */}
				{currentStep === 3 && (
					<>
						<h2 className="text-lg font-semibold">Additional Information</h2>

						<form.Field name="dateOfBirth">
							{field => (
								<FormField label="Date of Birth">
									<input
										id={field.name}
										type="date"
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</FormField>
							)}
						</form.Field>

						<form.Field name="emergencyContact">
							{field => (
								<FormField label="Emergency Contact">
									<input
										id={field.name}
										type="text"
										value={field.state.value}
										onChange={e => field.handleChange(e.target.value)}
										placeholder="Name and phone number"
										className={inputClass}
									/>
								</FormField>
							)}
						</form.Field>
					</>
				)}

				{/* Step 4 – Signature */}
				{currentStep === 4 && (
					<>
						<h2 className="text-lg font-semibold">Signature</h2>

						<div className="space-y-2">
							<p className={labelClass}>Please sign below *</p>
							<form.Field name="signatureData">
								{field => (
									<SignatureCanvas
										value={field.state.value}
										onChange={sig => {
											field.handleChange(sig)
											form.setFieldValue(
												'signatureDate',
												new Date().toISOString(),
											)
										}}
									/>
								)}
							</form.Field>
						</div>

						<form.Field name="signatureDate">
							{field =>
								field.state.value ? (
									<p className="text-sm italic text-zinc-500">
										Signed on:{' '}
										{new Date(field.state.value).toLocaleDateString()}
									</p>
								) : null
							}
						</form.Field>
					</>
				)}
			</form>
		</div>
	)
}
