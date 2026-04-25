import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { getDB } from '@start-concepts/shared-packages/database'
import {
	completeIntakeFormAndCreatePatient,
	getIntakeForm,
	saveIntakeFormDraft,
} from '@start-concepts/shared-packages/db/patients'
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
import type {
	PartialIntakeFormData,
	MedicationEntry,
	HouseholdMemberEntry,
	GuardianEntry,
	ReleaseContactEntry,
	DiagnosisEntry,
	SurgeryEntry,
	AllergyEntry,
	TherapyEvaluationEntry,
	PhysicianEntry,
} from '../lib/formTypes'
import { authMiddleware } from '../middleware/auth'
import { IntakeFormSchema } from '@start-concepts/shared-packages/validation_schemas/intakeForm'

// ─── Server functions ────────────────────────────────────────────────────────

const checkAuthAndPermission = createServerFn()
	.middleware([authMiddleware])
	.inputValidator((d: { formId?: string }) => d)
	.handler(async ({ data }) => {
		const auth = getAuth(env.DB)
		const session = await auth.api.getSession({ headers: getRequestHeaders() })
		const db = getDB(env.DB)
		const canWrite = await writeForm(db, session?.user ?? null)
		if (!canWrite) throw redirect({ to: '/dashboard' })
		const role = (session?.user as { role?: string })?.role
		if (role === 'role_parent') {
			if (!data.formId) throw redirect({ to: '/dashboard' })
			const form = (await getIntakeForm(db, data.formId)) as {
				assignedToUserId?: string | null
			} | null
			if (!form || form.assignedToUserId !== session?.user?.id) {
				throw redirect({ to: '/dashboard' })
			}
		}
		return { authenticated: true }
	})

const loadFormFn = createServerFn({ method: 'GET' })
	.middleware([authMiddleware])
	.inputValidator((d: { formId: string }) => d)
	.handler(async ({ data }) => {
		const dataService = (env as typeof env & { DATA_SERVICE: Fetcher })
			.DATA_SERVICE
		const [d1Form, doRes] = await Promise.all([
			getIntakeForm(getDB(env.DB), data.formId),
			dataService.fetch(
				`https://internal/intake-form/get?formId=${data.formId}`,
			),
		])
		const doData = doRes.ok
		? ((await doRes.json()) as {
			// biome-ignore lint/suspicious/noExplicitAny: DO draft data is loosely typed JSON
			draftData: Record<string, any> | null
				} | null)
			: null
		return {
			signatureData: d1Form?.signatureData ?? null,
			signatureDate: d1Form?.signatureDate ?? null,
			draftData: doData?.draftData ?? null,
		}
	})

const saveFormFn = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.inputValidator(
		(d: {
			formId: string
			draftData: PartialIntakeFormData
			signatureData?: string
			signatureDate?: string
			assignedToUserId?: string
		}) => d,
	)
	.handler(async ({ data }) => {
		const auth = getAuth(env.DB)
		const session = await auth.api.getSession({ headers: getRequestHeaders() })
		const dataService = (env as typeof env & { DATA_SERVICE: Fetcher })
			.DATA_SERVICE
		// D1 save is critical — always runs first
		await saveIntakeFormDraft(
			getDB(env.DB),
			data.formId,
			data.signatureData,
			data.signatureDate,
			session?.user?.id,
			data.assignedToUserId,
		)
		// DO draft save is best-effort — data-service may be unavailable in local dev
		await dataService
			.fetch(`https://internal/intake-form/save?formId=${data.formId}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(data.draftData),
			})
			.catch(() => {})
	})

const completeFormFn = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.inputValidator((d: { formId: string }) => d)
	.handler(async ({ data }) => {
		const dataService = (env as typeof env & { DATA_SERVICE: Fetcher })
			.DATA_SERVICE
		const doRes = await dataService.fetch(
			`https://internal/intake-form/get?formId=${data.formId}`,
		)
		const doData = doRes.ok
			? ((await doRes.json()) as {
					draftData: Record<string, unknown> | null
				} | null)
			: null
		const draftData = doData?.draftData ?? {}
		const result = await completeIntakeFormAndCreatePatient(
			getDB(env.DB),
			data.formId,
			draftData,
		)
		await dataService.fetch(
			`https://internal/intake-form/completed?formId=${data.formId}`,
			{
				method: 'POST',
			},
		)
		return result
	})

// ─── Route ───────────────────────────────────────────────────────────────────

export const Route = createFileRoute('/writeForm')({
	validateSearch: (search: Record<string, unknown>) => ({
		formId: search.formId as string | undefined,
		assignedTo: search.assignedTo as string | undefined,
	}),
	beforeLoad: async ({ search }) => {
		await checkAuthAndPermission({ data: { formId: search.formId } })
	},
	loader: async ({ location }) => {
		const { formId } = location.search as { formId?: string }
		if (!formId) return null
		return loadFormFn({ data: { formId } })
	},
	component: RouteComponent,
})

// ─── Helpers ─────────────────────────────────────────────────────────────────

const TOTAL_STEPS = FORM_STEPS.length + 1 // +1 for signature step

const inputClass =
	'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-600 dark:bg-zinc-800 dark:text-white'

const labelClass = 'block text-sm font-medium text-zinc-700 dark:text-zinc-300'

const checkboxClass =
	'h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500'

const FORM_DEFAULT_VALUES = {
	signatureData: null as string | null,
	signatureDate: null as string | null,
	patient: {
		firstName: '',
		lastName: '',
		middleInitial: '',
		suffix: '',
		dateOfBirth: '',
		ssn: '',
		gender: '',
		medicaidNumber: '',
		startOfCare: '',
		photoMediaConsent: false,
		address: '',
		aptUnit: '',
		city: '',
		zipCode: '',
	},
	medicalHistory: {
		lastPcpVisit: '',
		pastMedicalHistory: '',
		bloodTransfusion: false,
		bloodTransfusionWhen: '',
		bloodTransfusionWhere: '',
		birthTermType: null as 'full' | 'premature' | null,
		birthWeeks: '',
		birthWeight: '',
		birthHospital: '',
		birthProblems: '',
	},
	immunizations: {
		chickenPox: false,
		measles: false,
		hiv: false,
		tuberculosis: false,
		other: '',
	},
	feeding: {
		formula: '',
		route: '',
		frequency: '',
		breastfed: false,
		breastfedDuration: '',
		formulaFed: false,
		feedingOther: '',
		sleepPatterns: '',
	},
	medications: [] as MedicationEntry[],
	householdMembers: [] as HouseholdMemberEntry[],
	guardians: [] as GuardianEntry[],
	releaseContacts: [] as ReleaseContactEntry[],
	homeCare: { providerName: '', phone: '', fax: '' },
	dme: { providerName: '', phone: '', fax: '' },
	pharmacy: { pharmacyName: '', phone: '', fax: '' },
	socialServices: { providerName: '' },
	physicians: [] as PhysicianEntry[],
	hospitalInfo: { hospitalOfChoice: '', dnrOrder: false },
	diagnoses: [] as DiagnosisEntry[],
	surgeries: [] as SurgeryEntry[],
	allergies: [] as AllergyEntry[],
	therapyEvaluations: [] as TherapyEvaluationEntry[],
	insurance: {
		primaryType: null as 'medicaid' | 'private' | null,
		primaryMedicaidNumber: '',
		primaryProviderName: '',
		secondaryProviderName: '',
		insuranceNotes: '',
	},
	referral: {
		dateOfReferral: '',
		status: '',
		personCallingReferral: '',
		referralPhone: '',
		referralSource: '',
		otherSourceNotes: '',
		presentlyAtHospital: false,
		hospitalRoomUnit: '',
		transportNeeded: false,
		initialTourAndIntakeDate: '',
		notes: '',
	},
}

function Field({
	label,
	children,
	errors,
}: {
	label: string
	children: React.ReactNode
	errors?: ({ message: string } | undefined)[]
}) {
	const firstError = errors?.find(e => e !== undefined)
	return (
		<div className="space-y-1">
			<p className={labelClass}>{label}</p>
			{children}
			{firstError && (
				<p className="text-xs text-red-500">{firstError.message}</p>
			)}
		</div>
	)
}

function SectionHeading({ children }: { children: React.ReactNode }) {
	return (
		<h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-wide mt-4 mb-2">
			{children}
		</h3>
	)
}

function GroupHeading({ children }: { children: React.ReactNode }) {
	return (
		<h3 className="text-base font-semibold text-zinc-700 dark:text-zinc-200 mt-6 mb-1 border-b border-zinc-200 dark:border-zinc-700 pb-1">
			{children}
		</h3>
	)
}

function ContactIdUpload({
	value,
	onChange,
}: {
	value: string | null | undefined
	onChange: (key: string | null) => void
}) {
	const [uploading, setUploading] = useState(false)
	const inputRef = useRef<HTMLInputElement>(null)

	async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0]
		if (!file) return
		setUploading(true)
		try {
			const fd = new FormData()
			fd.append('file', file)
			const result = await fetch('/api/r2_bucket/release_contact_id/upload', {
				method: 'POST',
				body: fd,
			})
			if (!result.ok) {
				toast.error(await result.text())
				return
			}
			const { key } = (await result.json()) as { key: string }
			onChange(key)
		} catch {
			toast.error('Upload failed')
		} finally {
			setUploading(false)
			if (inputRef.current) inputRef.current.value = ''
		}
	}

	return (
		<div className="flex items-center gap-3 text-sm">
			<input
				ref={inputRef}
				type="file"
				accept=".pdf,.png,.jpg,.jpeg"
				className="hidden"
				onChange={handleFileChange}
			/>
			{value ? (
				<>
					<span className="text-green-600 dark:text-green-400 font-medium">
						ID on file ✓
					</span>
					<a
						href={`/api/r2_bucket/release_contact_id/file?key=${encodeURIComponent(value)}`}
						target="_blank"
						rel="noreferrer"
						className="text-xs text-blue-600 hover:text-blue-700"
					>
						View
					</a>
					<button
						type="button"
						onClick={() => onChange(null)}
						className="text-xs text-red-500 hover:text-red-600"
					>
						Remove
					</button>
				</>
			) : uploading ? (
				<span className="text-zinc-500">Uploading...</span>
			) : (
				<button
					type="button"
					onClick={() => inputRef.current?.click()}
					className="text-xs border border-zinc-300 dark:border-zinc-600 rounded px-2 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-700"
				>
					Upload ID
				</button>
			)}
		</div>
	)
}

// ─── Component ───────────────────────────────────────────────────────────────

function RouteComponent() {
	const { formId, assignedTo } = Route.useSearch()
	const serverData = Route.useLoaderData()
	const navigate = useNavigate()

	// Generate a formId if none is in the URL
	useEffect(() => {
		if (!formId) {
			navigate({
				to: '/writeForm',
				search: { formId: crypto.randomUUID(), assignedTo },
				replace: true,
			})
		}
	}, [formId, assignedTo, navigate])

	if (!formId) return null

	// key={formId} ensures FormBody remounts (and re-reads localStorage) if the formId ever changes
	return (
		<FormBody
			key={formId}
			formId={formId}
			assignedTo={assignedTo}
			serverData={serverData}
		/>
	)
}

function FormBody({
	formId,
	assignedTo,
	serverData,
}: {
	formId: string
	assignedTo?: string
	serverData: Awaited<ReturnType<typeof loadFormFn>> | null
}) {
	const navigate = useNavigate()
	const [currentStep, setCurrentStep] = useState(1)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const isSavingRef = useRef(false)

	// Load localStorage synchronously before useForm so defaultValues are correct from the start.
	// FormBody only mounts once per formId (via key={formId}), so this runs exactly once.
	const saved = formStorage.load(formId)
	const serverDraft = serverData?.draftData ?? {}
	const merged = saved ? { ...serverDraft, ...saved } : serverDraft
	const initialFormValues = {
		...FORM_DEFAULT_VALUES,
		...merged,
		signatureData: serverData?.signatureData ?? null,
		signatureDate: serverData?.signatureDate?.toISOString() ?? null,
	} as typeof FORM_DEFAULT_VALUES

	const form = useForm({
		defaultValues: initialFormValues,
		validators: { onChange: IntakeFormSchema },
		onSubmit: async ({ value }) => {
			if (!value.signatureData) {
				toast.error('Please provide a signature before submitting.')
				return
			}
			setIsSubmitting(true)
			try {
				const { signatureData, signatureDate, ...patientData } = value
				await saveFormFn({
					data: {
						formId,
						draftData: patientData,
						signatureData: signatureData ?? undefined,
						signatureDate: signatureDate ?? undefined,
						assignedToUserId: assignedTo,
					},
				})
				await completeFormFn({ data: { formId } })
				formStorage.clear(formId)
				toast.success('Form submitted successfully!')
				navigate({ to: '/patients' })
			} catch (error) {
				console.error('Submission error:', error)
				toast.error('Error submitting form. Please try again.')
			} finally {
				setIsSubmitting(false)
			}
		},
	})

	// Auto-save to localStorage on every change
	useEffect(() => {
		return form.baseStore.subscribe(({ currentVal }) => {
			const { signatureData, signatureDate, ...patientData } = currentVal.values
			void signatureData
			void signatureDate
			formStorage.save(formId, patientData)
		})
	}, [form.baseStore, formId])

	// Save to server when navigating between steps
	const handleStepChange = async (newStep: number) => {
		if (!formId || isSavingRef.current) return
		isSavingRef.current = true
		try {
			const value = form.state.values
			const { signatureData, signatureDate, ...patientData } = value
			await saveFormFn({
				data: {
					formId,
					draftData: patientData,
					signatureData: signatureData ?? undefined,
					signatureDate: signatureDate ?? undefined,
					assignedToUserId: assignedTo,
				},
			})
		} catch {
			// silent — localStorage still has the data
		} finally {
			isSavingRef.current = false
		}
		setCurrentStep(newStep)
	}

	const canProceed = () => {
		if (currentStep === TOTAL_STEPS) {
			return !!form.state.values.signatureData
		}
		return true
	}

	return (
		<div className="max-w-2xl mx-auto p-6">
			<h1 className="text-2xl font-semibold mb-1">Patient Intake Form</h1>
			<p className="mb-6 text-sm text-zinc-500">Form ID: {formId}</p>

			<form
				onSubmit={e => {
					e.preventDefault()
					e.stopPropagation()
					form.handleSubmit()
				}}
				className="space-y-5 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
			>
				<FormNavigation
					currentStep={currentStep}
					onStepChange={handleStepChange}
					canProceed={canProceed()}
					isSubmitting={isSubmitting}
					totalSteps={TOTAL_STEPS}
				/>

				{/* Step 1 – Patient Information */}
				<div hidden={currentStep !== 1}>
					<h2 className="text-lg font-semibold">Patient Information</h2>
					<div className="grid grid-cols-2 gap-4">
						<form.Field name="patient.firstName">
							{field => (
								<Field
									label="First Name"
									errors={
										field.state.meta.isTouched ? field.state.meta.errors : []
									}
								>
									<input
										type="text"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="patient.lastName">
							{field => (
								<Field
									label="Last Name"
									errors={
										field.state.meta.isTouched ? field.state.meta.errors : []
									}
								>
									<input
										type="text"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="patient.middleInitial">
							{field => (
								<Field
									label="Middle Initial"
									errors={
										field.state.meta.isTouched ? field.state.meta.errors : []
									}
								>
									<input
										type="text"
										maxLength={1}
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="patient.suffix">
							{field => (
								<Field
									label="Suffix"
									errors={
										field.state.meta.isTouched ? field.state.meta.errors : []
									}
								>
									<input
										type="text"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="patient.dateOfBirth">
							{field => (
								<Field label="Date of Birth" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<input
										type="date"
										placeholder="MM/DD/YYYY"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="patient.gender">
							{field => (
								<Field label="Gender" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<select
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									>
										<option value="">Select...</option>
										<option value="M">M</option>
										<option value="F">F</option>
									</select>
								</Field>
							)}
						</form.Field>
						<form.Field name="patient.startOfCare">
							{field => (
								<Field label="Start of Care" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<input
										type="date"
										placeholder="MM/DD/YYYY"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
					</div>
					<SectionHeading>Address</SectionHeading>
					<div className="grid grid-cols-2 gap-4">
						<div className="col-span-2">
							<form.Field name="patient.address">
								{field => (
									<Field label="Street Address" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
										<input
											type="text"
											value={field.state.value ?? ''}
											onChange={e => field.handleChange(e.target.value)}
											className={inputClass}
										/>
									</Field>
								)}
							</form.Field>
						</div>
						<form.Field name="patient.aptUnit">
							{field => (
								<Field label="Apt / Unit" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<input
										type="text"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="patient.city">
							{field => (
								<Field label="City" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<input
										type="text"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="patient.zipCode">
							{field => (
								<Field label="ZIP Code" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<input
										type="text"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
					</div>
					<div className="flex items-center gap-2 mt-2">
						<form.Field name="patient.photoMediaConsent">
							{field => (
								<>
									<input
										type="checkbox"
										id="photoConsent"
										checked={field.state.value ?? false}
										onChange={e => field.handleChange(e.target.checked)}
										className={checkboxClass}
									/>
									<label htmlFor="photoConsent" className={labelClass}>
										Photo and media release consent
									</label>
								</>
							)}
						</form.Field>
					</div>
				</div>

				{/* Step 2 – Medical History */}
				<div hidden={currentStep !== 2}>
					<h2 className="text-lg font-semibold">Medical History</h2>
					<div className="grid grid-cols-2 gap-4">
						<form.Field name="medicalHistory.lastPcpVisit">
							{field => (
								<Field label="Last PCP Visit" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<input
										type="date"
										placeholder="MM/DD/YYYY"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="medicalHistory.birthTermType">
							{field => (
								<Field label="Birth Term" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<select
										value={field.state.value ?? ''}
										onChange={e =>
											field.handleChange(
												(e.target.value || null) as 'full' | 'premature' | null,
											)
										}
										className={inputClass}
									>
										<option value="">— Select —</option>
										<option value="full">Full term</option>
										<option value="premature">Premature</option>
									</select>
								</Field>
							)}
						</form.Field>
						<form.Field name="medicalHistory.birthWeeks">
							{field => (
								<Field label="Weeks at Birth" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<input
										type="text"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="medicalHistory.birthWeight">
							{field => (
								<Field label="Birth Weight" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<input
										type="text"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="medicalHistory.birthHospital">
							{field => (
								<Field label="Birth Hospital" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
									<input
										type="text"
										value={field.state.value ?? ''}
										onChange={e => field.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
					</div>
					<form.Field name="medicalHistory.pastMedicalHistory">
						{field => (
							<Field label="Past Medical History" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
								<textarea
									rows={3}
									value={field.state.value ?? ''}
									onChange={e => field.handleChange(e.target.value)}
									className={inputClass}
								/>
							</Field>
						)}
					</form.Field>
					<form.Field name="medicalHistory.birthProblems">
						{field => (
							<Field label="Birth Problems" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
								<textarea
									rows={2}
									value={field.state.value ?? ''}
									onChange={e => field.handleChange(e.target.value)}
									className={inputClass}
								/>
							</Field>
						)}
					</form.Field>
					<div className="flex flex-wrap gap-4">
						<form.Field name="medicalHistory.bloodTransfusion">
							{field => (
								<label className="flex items-center gap-2 text-sm">
									<input
										type="checkbox"
										checked={field.state.value ?? false}
										onChange={e => field.handleChange(e.target.checked)}
										className={checkboxClass}
									/>
									Blood Transfusion
								</label>
							)}
						</form.Field>
					</div>

					<form.Subscribe
						selector={state => state.values.medicalHistory.bloodTransfusion}
					>
						{bloodTransfusion =>
							bloodTransfusion && (
								<div className="flex flex-wrap gap-4">
									<form.Field name="medicalHistory.bloodTransfusionWhen">
										{field => (
											<Field label="Blood Transfusion — When" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
												<input
													type="text"
													value={field.state.value ?? ''}
													onChange={e => field.handleChange(e.target.value)}
													className={inputClass}
													placeholder="e.g. March 2010"
												/>
											</Field>
										)}
									</form.Field>
									<form.Field name="medicalHistory.bloodTransfusionWhere">
										{field => (
											<Field label="Blood Transfusion — Where" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
												<input
													type="text"
													value={field.state.value ?? ''}
													onChange={e => field.handleChange(e.target.value)}
													className={inputClass}
													placeholder="e.g. General Hospital"
												/>
											</Field>
										)}
									</form.Field>
								</div>
							)
						}
					</form.Subscribe>

					<SectionHeading>Immunizations</SectionHeading>
					<div className="flex flex-wrap gap-4">
						{(['chickenPox', 'measles', 'hiv', 'tuberculosis'] as const).map(
							name => (
								<form.Field key={name} name={`immunizations.${name}`}>
									{field => (
										<label className="flex items-center gap-2 text-sm capitalize">
											<input
												type="checkbox"
												checked={field.state.value ?? false}
												onChange={e => field.handleChange(e.target.checked)}
												className={checkboxClass}
											/>
											{name === 'chickenPox'
												? 'Chicken Pox'
												: name.charAt(0).toUpperCase() + name.slice(1)}
										</label>
									)}
								</form.Field>
							),
						)}
					</div>
					<form.Field name="immunizations.other">
						{field => (
							<Field label="Other Immunizations" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
								<input
									type="text"
									value={field.state.value ?? ''}
									onChange={e => field.handleChange(e.target.value)}
									className={inputClass}
								/>
							</Field>
						)}
					</form.Field>

					<SectionHeading>Feeding &amp; Development</SectionHeading>
					<form.Subscribe
						selector={state => ({
							breastfed: state.values.feeding.breastfed,
							formulaFed: state.values.feeding.formulaFed,
						})}
					>
						{({ breastfed, formulaFed }) => {
							const feedingType = breastfed
								? 'breastfed'
								: formulaFed
									? 'formula'
									: 'other'
							return (
								<>
									<div className="flex gap-6 mb-2">
										{(['breastfed', 'formula', 'other'] as const).map(opt => (
											<label
												key={opt}
												className="flex items-center gap-2 text-sm"
											>
												<input
													type="radio"
													name="feedingType"
													checked={feedingType === opt}
													onChange={() => {
														form.setFieldValue(
															'feeding.breastfed',
															opt === 'breastfed',
														)
														form.setFieldValue(
															'feeding.formulaFed',
															opt === 'formula',
														)
													}}
													className={checkboxClass}
												/>
												{opt === 'formula'
													? 'Formula Fed'
													: opt.charAt(0).toUpperCase() + opt.slice(1)}
											</label>
										))}
									</div>
									{feedingType !== 'other' && (
										<div className="grid grid-cols-2 gap-4">
											{/* {feedingType === 'formula' && (
													<form.Field name="feeding.formula">
														{field => (
															<Field label="Formula">
																<input type="text" value={field.state.value ?? ''} onChange={e => field.handleChange(e.target.value)} className={inputClass} />
															</Field>
														)}
													</form.Field>
												)} */}
											<form.Field name="feeding.frequency">
												{field => (
													<Field label="Frequency" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
														<input
															type="text"
															value={field.state.value ?? ''}
															onChange={e => field.handleChange(e.target.value)}
															className={inputClass}
															placeholder="e.g. every 3 hours"
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name="feeding.route">
												{field => (
													<Field label="Route" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
														<input
															type="text"
															value={field.state.value ?? ''}
															onChange={e => field.handleChange(e.target.value)}
															className={inputClass}
															placeholder="e.g. oral, NG tube"
														/>
													</Field>
												)}
											</form.Field>
											{feedingType === 'breastfed' && (
												<form.Field name="feeding.breastfedDuration">
													{field => (
														<Field label="Breastfed Duration" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
															<input
																type="text"
																value={field.state.value ?? ''}
																onChange={e =>
																	field.handleChange(e.target.value)
																}
																className={inputClass}
																placeholder="e.g. 6 months"
															/>
														</Field>
													)}
												</form.Field>
											)}
										</div>
									)}
									{feedingType === 'other' && (
										<form.Field name="feeding.feedingOther">
											{field => (
												<Field label="Other Feeding Notes" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
													<textarea
														rows={2}
														value={field.state.value ?? ''}
														onChange={e => field.handleChange(e.target.value)}
														className={inputClass}
													/>
												</Field>
											)}
										</form.Field>
									)}
								</>
							)
						}}
					</form.Subscribe>
					<form.Field name="feeding.sleepPatterns">
						{field => (
							<Field label="Sleep Patterns" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
								<textarea
									rows={2}
									value={field.state.value ?? ''}
									onChange={e => field.handleChange(e.target.value)}
									className={inputClass}
								/>
							</Field>
						)}
					</form.Field>

					<SectionHeading>Medications</SectionHeading>
					<form.Field name="medications" mode="array">
						{field => (
							<div className="space-y-4">
								{field.state.value?.map((item, i) => (
									<div
										key={(item as { id?: string }).id ?? i}
										className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-4 space-y-3"
									>
										<div className="flex justify-between items-center">
											<span className="text-sm font-medium">
												Medication {i + 1}
											</span>
											<button
												type="button"
												onClick={() => field.removeValue(i)}
												className="text-xs text-red-500 hover:text-red-700"
											>
												Remove
											</button>
										</div>
										<div className="grid grid-cols-2 gap-3">
											<form.Field name={`medications[${i}].medicationName`}>
												{f => (
													<Field label="Name *" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`medications[${i}].dosage`}>
												{f => (
													<Field label="Dosage" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`medications[${i}].frequency`}>
												{f => (
													<Field label="Frequency" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`medications[${i}].prescribedBy`}>
												{f => (
													<Field label="Prescribed By" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
										</div>
									</div>
								))}
								<button
									type="button"
									onClick={() => field.pushValue({ medicationName: '' })}
									className="text-sm text-blue-600 hover:text-blue-700 font-medium"
								>
									+ Add Medication
								</button>
							</div>
						)}
					</form.Field>
				</div>

				{/* Step 3 – Contacts & Care Network */}
				<div hidden={currentStep !== 3}>
					<h2 className="text-lg font-semibold">Contacts &amp; Care Network</h2>
					<SectionHeading>Household Members</SectionHeading>
					<form.Field name="householdMembers" mode="array">
						{field => (
							<div className="space-y-3">
								{field.state.value?.map((item, i) => (
									<div
										key={(item as { id?: string }).id ?? i}
										className="flex gap-3 items-end"
									>
										<form.Field name={`householdMembers[${i}].name`}>
											{f => (
												<div className="flex-1">
													<Field label="Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												</div>
											)}
										</form.Field>
										<form.Field name={`householdMembers[${i}].relationship`}>
											{f => (
												<div className="flex-1">
													<Field label="Relationship" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												</div>
											)}
										</form.Field>
										<button
											type="button"
											onClick={() => field.removeValue(i)}
											className="text-xs text-red-500 pb-2"
										>
											Remove
										</button>
									</div>
								))}
								<button
									type="button"
									onClick={() => field.pushValue({ name: '' })}
									className="text-sm text-blue-600 hover:text-blue-700 font-medium"
								>
									+ Add Member
								</button>
							</div>
						)}
					</form.Field>

					<SectionHeading>Guardians</SectionHeading>
					<form.Field name="guardians" mode="array">
						{field => (
							<div className="space-y-4">
								{field.state.value?.map((item, i) => (
									<div
										key={(item as { id?: string }).id ?? i}
										className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-4 space-y-3"
									>
										<div className="flex justify-between items-center">
											{/* <label className="flex items-center gap-2 text-sm font-medium"> */}
											<span className="text-sm font-medium">
												Guardian {i + 1}
											</span>
											<div className="flex items-center gap-3">
												<form.Field name={`guardians[${i}].isPrimary`}>
													{f => (
														<input
															type="radio"
															name="primaryGuardian"
															checked={f.state.value ?? false}
															onChange={() =>
																field.setValue(
																	field.state.value?.map((g, j) => ({
																		...g,
																		isPrimary: j === i,
																	})) ?? [],
																)
															}
															className={checkboxClass}
														/>
													)}
												</form.Field>
												{/* Guardian {i + 1}{(item as {isPrimary?: boolean}).isPrimary && <span className="text-xs text-blue-600 font-normal ml-1">(Primary)</span>} */}
												Primary
												{/* </label> */}
												<button
													type="button"
													onClick={() => field.removeValue(i)}
													className="text-xs text-red-500"
												>
													Remove
												</button>
											</div>
										</div>
										<div className="grid grid-cols-2 gap-3">
											<form.Field name={`guardians[${i}].firstName`}>
												{f => (
													<Field label="First Name *" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`guardians[${i}].lastName`}>
												{f => (
													<Field label="Last Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`guardians[${i}].relationship`}>
												{f => (
													<Field label="Relationship" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`guardians[${i}].phone`}>
												{f => (
													<Field label="Phone" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="tel"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`guardians[${i}].secondaryPhone`}>
												{f => (
													<Field label="Secondary Phone" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="tel"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`guardians[${i}].email`}>
												{f => (
													<Field label="Email" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="email"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`guardians[${i}].primaryLanguage`}>
												{f => (
													<Field label="Primary Language" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
										</div>
									</div>
								))}
								<button
									type="button"
									onClick={() =>
										field.pushValue({
											firstName: '',
											orderIndex: (field.state.value?.length ?? 0) + 1,
										})
									}
									className="text-sm text-blue-600 hover:text-blue-700 font-medium"
								>
									+ Add Guardian
								</button>
							</div>
						)}
					</form.Field>

					<SectionHeading>Release Contacts</SectionHeading>
					<form.Field name="releaseContacts" mode="array">
						{field => (
							<div className="space-y-4">
								{field.state.value?.map((item, i) => (
									<div
										key={(item as { id?: string }).id ?? i}
										className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-4 space-y-3"
									>
										<div className="flex justify-between items-center">
											<span className="text-sm font-medium">
												Contact {i + 1}
											</span>
											<button
												type="button"
												onClick={() => field.removeValue(i)}
												className="text-xs text-red-500"
											>
												Remove
											</button>
										</div>
										<div className="grid grid-cols-2 gap-3">
											<form.Field name={`releaseContacts[${i}].firstName`}>
												{f => (
													<Field label="First Name *" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`releaseContacts[${i}].lastName`}>
												{f => (
													<Field label="Last Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`releaseContacts[${i}].relationship`}>
												{f => (
													<Field label="Relationship" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`releaseContacts[${i}].phone`}>
												{f => (
													<Field label="Phone" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="tel"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`releaseContacts[${i}].secondaryPhone`}>
												{f => (
													<Field label="Secondary Phone" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="tel"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
										</div>
										<form.Field name={`releaseContacts[${i}].idFileKey`}>
											{f => (
												<ContactIdUpload
													value={f.state.value}
													onChange={key => {
														f.handleChange(key)
														form.setFieldValue(
															`releaseContacts[${i}].idOnFile`,
															!!key,
														)
													}}
												/>
											)}
										</form.Field>
									</div>
								))}
								<button
									type="button"
									onClick={() => field.pushValue({ firstName: '' })}
									className="text-sm text-blue-600 hover:text-blue-700 font-medium"
								>
									+ Add Contact
								</button>
							</div>
						)}
					</form.Field>

					<SectionHeading>Providers</SectionHeading>
					<SectionHeading>Home Care</SectionHeading>
					<div className="grid grid-cols-3 gap-4">
						<form.Field name="homeCare.providerName">
							{f => (
								<Field label="Provider Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="homeCare.phone">
							{f => (
								<Field label="Phone" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="tel"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="homeCare.fax">
							{f => (
								<Field label="Fax" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
					</div>
					<SectionHeading>DME</SectionHeading>
					<div className="grid grid-cols-3 gap-4">
						<form.Field name="dme.providerName">
							{f => (
								<Field label="Provider Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="dme.phone">
							{f => (
								<Field label="Phone" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="tel"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="dme.fax">
							{f => (
								<Field label="Fax" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
					</div>
					<SectionHeading>Pharmacy</SectionHeading>
					<div className="grid grid-cols-3 gap-4">
						<form.Field name="pharmacy.pharmacyName">
							{f => (
								<Field label="Pharmacy Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="pharmacy.phone">
							{f => (
								<Field label="Phone" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="tel"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="pharmacy.fax">
							{f => (
								<Field label="Fax" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
					</div>
					<SectionHeading>Social Services</SectionHeading>
					<form.Field name="socialServices.providerName">
						{f => (
							<Field label="Provider Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
								<input
									type="text"
									value={f.state.value ?? ''}
									onChange={e => f.handleChange(e.target.value)}
									className={inputClass}
								/>
							</Field>
						)}
					</form.Field>

					<SectionHeading>Physicians</SectionHeading>
					<form.Field name="physicians" mode="array">
						{field => (
							<div className="space-y-4">
								{field.state.value?.map((item, i) => (
									<div
										key={(item as { id?: string }).id ?? i}
										className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-4 space-y-3"
									>
										<div className="flex justify-between items-center">
											<span className="text-sm font-medium">
												Physician {i + 1}
											</span>
											<div className="flex items-center gap-3">
												{/* <label className="flex items-center gap-1 text-xs"> */}
												<form.Field name={`physicians[${i}].isPrimary`}>
													{f => (
														<input
															type="radio"
															name="primaryPhysician"
															checked={f.state.value ?? false}
															onChange={() =>
																field.setValue(
																	field.state.value?.map((p, j) => ({
																		...p,
																		isPrimary: j === i,
																	})) ?? [],
																)
															}
															className={checkboxClass}
														/>
													)}
												</form.Field>
												Primary
												{/* </label> */}
												<button
													type="button"
													onClick={() => field.removeValue(i)}
													className="text-xs text-red-500"
												>
													Remove
												</button>
											</div>
										</div>
										<div className="grid grid-cols-2 gap-3">
											<form.Field name={`physicians[${i}].firstName`}>
												{f => (
													<Field label="First Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`physicians[${i}].middleInitial`}>
												{f => (
													<Field label="Middle Initial" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
															maxLength={1}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`physicians[${i}].lastName`}>
												{f => (
													<Field label="Last Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`physicians[${i}].specialty`}>
												{f => (
													<Field label="Specialty" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`physicians[${i}].practiceGroup`}>
												{f => (
													<Field label="Practice Group" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`physicians[${i}].npi`}>
												{f => (
													<Field label="NPI" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`physicians[${i}].phone`}>
												{f => (
													<Field label="Phone" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="tel"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`physicians[${i}].fax`}>
												{f => (
													<Field label="Fax" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="tel"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field name={`physicians[${i}].address`}>
												{f => (
													<Field label="Address" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
										</div>
									</div>
								))}
								<button
									type="button"
									onClick={() =>
										field.pushValue({
											orderIndex: (field.state.value?.length ?? 0) + 1,
										})
									}
									className="text-sm text-blue-600 hover:text-blue-700 font-medium"
								>
									+ Add Physician
								</button>
							</div>
						)}
					</form.Field>
				</div>

				{/* Step 2 continued – Diagnoses, Therapy */}
				<div hidden={currentStep !== 2}>
					<GroupHeading>Diagnoses &amp; Surgeries</GroupHeading>
					<SectionHeading>Hospital Info</SectionHeading>
					<div className="grid grid-cols-2 gap-4">
						<form.Field name="hospitalInfo.hospitalOfChoice">
							{f => (
								<Field label="Hospital of Choice" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<div className="flex items-center gap-2 mt-6">
							<form.Field name="hospitalInfo.dnrOrder">
								{f => (
									<label className="flex items-center gap-2 text-sm">
										<input
											type="checkbox"
											checked={f.state.value ?? false}
											onChange={e => f.handleChange(e.target.checked)}
											className={checkboxClass}
										/>
										DNR Order
									</label>
								)}
							</form.Field>
						</div>
					</div>

					<SectionHeading>Diagnoses</SectionHeading>
					<form.Field name="diagnoses" mode="array">
						{field => (
							<div className="space-y-3">
								{field.state.value?.map((item, i) => (
									<div
										key={(item as { id?: string }).id ?? i}
										className="flex gap-3 items-end"
									>
										<form.Field name={`diagnoses[${i}].diagnosisCode`}>
											{f => (
												<div className="w-32">
													<Field label="ICD Code" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												</div>
											)}
										</form.Field>
										<form.Field name={`diagnoses[${i}].description`}>
											{f => (
												<div className="flex-1">
													<Field label="Description" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												</div>
											)}
										</form.Field>
										<button
											type="button"
											onClick={() => field.removeValue(i)}
											className="text-xs text-red-500 pb-2"
										>
											Remove
										</button>
									</div>
								))}
								<button
									type="button"
									onClick={() =>
										field.pushValue({
											orderIndex: (field.state.value?.length ?? 0) + 1,
										})
									}
									className="text-sm text-blue-600 hover:text-blue-700 font-medium"
								>
									+ Add Diagnosis
								</button>
							</div>
						)}
					</form.Field>

					<SectionHeading>Surgeries</SectionHeading>
					<form.Field name="surgeries" mode="array">
						{field => (
							<div className="space-y-3">
								{field.state.value?.map((item, i) => (
									<div
										key={(item as { id?: string }).id ?? i}
										className="flex gap-3 items-end"
									>
										<form.Field name={`surgeries[${i}].surgeryName`}>
											{f => (
												<div className="flex-1">
													<Field label="Surgery Name" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												</div>
											)}
										</form.Field>
										<button
											type="button"
											onClick={() => field.removeValue(i)}
											className="text-xs text-red-500 pb-2"
										>
											Remove
										</button>
									</div>
								))}
								<button
									type="button"
									onClick={() =>
										field.pushValue({
											orderIndex: (field.state.value?.length ?? 0) + 1,
											surgeryName: '',
										})
									}
									className="text-sm text-blue-600 hover:text-blue-700 font-medium"
								>
									+ Add Surgery
								</button>
							</div>
						)}
					</form.Field>

					<SectionHeading>Allergies</SectionHeading>
					<form.Field name="allergies" mode="array">
						{field => (
							<div className="space-y-3">
								{field.state.value?.map((item, i) => (
									<div
										key={(item as { id?: string }).id ?? i}
										className="flex gap-3 items-end"
									>
										<form.Field name={`allergies[${i}].allergen`}>
											{f => (
												<div className="flex-1">
													<Field label="Allergen" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												</div>
											)}
										</form.Field>
										<form.Field name={`allergies[${i}].reaction`}>
											{f => (
												<div className="flex-1">
													<Field label="Reaction" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												</div>
											)}
										</form.Field>
										<button
											type="button"
											onClick={() => field.removeValue(i)}
											className="text-xs text-red-500 pb-2"
										>
											Remove
										</button>
									</div>
								))}
								<button
									type="button"
									onClick={() => field.pushValue({ allergen: '' })}
									className="text-sm text-blue-600 hover:text-blue-700 font-medium"
								>
									+ Add Allergy
								</button>
							</div>
						)}
					</form.Field>

					<SectionHeading>Therapy Evaluations</SectionHeading>
					<form.Field name="therapyEvaluations" mode="array">
						{field => (
							<div className="space-y-4">
								{field.state.value?.map((item, i) => (
									<div
										key={(item as { id?: string }).id ?? i}
										className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-4 space-y-3"
									>
										<div className="flex justify-between items-center">
											<span className="text-sm font-medium">
												Evaluation {i + 1}
											</span>
											<button
												type="button"
												onClick={() => field.removeValue(i)}
												className="text-xs text-red-500"
											>
												Remove
											</button>
										</div>
										<div className="grid grid-cols-2 gap-3">
											<form.Field
												name={`therapyEvaluations[${i}].evaluationDescription`}
											>
												{f => (
													<Field label="Description" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field
												name={`therapyEvaluations[${i}].locationName`}
											>
												{f => (
													<Field label="Location" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="text"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
											<form.Field
												name={`therapyEvaluations[${i}].evaluationDate`}
											>
												{f => (
													<Field label="Date" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
														<input
															type="date"
															placeholder="MM/DD/YYYY"
															value={f.state.value ?? ''}
															onChange={e => f.handleChange(e.target.value)}
															className={inputClass}
														/>
													</Field>
												)}
											</form.Field>
										</div>
									</div>
								))}
								<button
									type="button"
									onClick={() => field.pushValue({})}
									className="text-sm text-blue-600 hover:text-blue-700 font-medium"
								>
									+ Add Evaluation
								</button>
							</div>
						)}
					</form.Field>
				</div>

				{/* Step 4 – Insurance & Referral */}
				<div hidden={currentStep !== 4}>
					<h2 className="text-lg font-semibold">Insurance & Referral</h2>
					<SectionHeading>Insurance</SectionHeading>
					<form.Field name="insurance.primaryType">
						{f => (
							<div className="flex gap-6 mb-2">
								{(['medicaid', 'private'] as const).map(opt => (
									<label
										key={opt}
										className="flex items-center gap-2 text-sm capitalize"
									>
										<input
											type="radio"
											name="insurancePrimaryType"
											checked={f.state.value === opt}
											onChange={() => {
												f.handleChange(opt)
												form.setFieldValue(
													'insurance.primaryProviderName',
													opt === 'medicaid' ? 'Medicaid' : '',
												)
											}}
											className={checkboxClass}
										/>
										{opt.charAt(0).toUpperCase() + opt.slice(1)}
									</label>
								))}
							</div>
						)}
					</form.Field>
					<form.Subscribe
						selector={state => state.values.insurance.primaryType}
					>
						{primaryType => (
							<>
								{primaryType === 'medicaid' && (
									<div className="grid grid-cols-2 gap-4">
										<form.Field name="patient.ssn">
											{field => (
												<Field label="SSN" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
													<input
														type="text"
														value={field.state.value ?? ''}
														onChange={e => field.handleChange(e.target.value)}
														className={inputClass}
													/>
												</Field>
											)}
										</form.Field>
										<form.Field name="patient.medicaidNumber">
											{field => (
												<Field label="Medicaid Number" errors={field.state.meta.isTouched ? field.state.meta.errors : []}>
													<input
														type="text"
														value={field.state.value ?? ''}
														onChange={e => field.handleChange(e.target.value)}
														className={inputClass}
													/>
												</Field>
											)}
										</form.Field>
										{/* <form.Field name="insurance.primaryMedicaidNumber">
												{f => <Field label="Insurance Medicaid Number"><input type="text" value={f.state.value ?? ''} onChange={e => f.handleChange(e.target.value)} className={inputClass} /></Field>}
											</form.Field> */}
									</div>
								)}
								<div className="grid grid-cols-2 gap-4 mt-2">
									<form.Field name="insurance.primaryProviderName">
										{f => (
											<Field label="Primary Provider" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
												{primaryType === 'medicaid' ? (
													<input
														type="text"
														value="Medicaid"
														readOnly
														className={`${inputClass} bg-zinc-100 dark:bg-zinc-700 text-zinc-500 cursor-not-allowed`}
													/>
												) : (
													<input
														type="text"
														value={f.state.value ?? ''}
														onChange={e => f.handleChange(e.target.value)}
														className={inputClass}
														placeholder="Provider name"
													/>
												)}
											</Field>
										)}
									</form.Field>
									<form.Field name="insurance.secondaryProviderName">
										{f => (
											<Field label="Secondary Provider" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
												<input
													type="text"
													value={f.state.value ?? ''}
													onChange={e => f.handleChange(e.target.value)}
													className={inputClass}
												/>
											</Field>
										)}
									</form.Field>
								</div>
							</>
						)}
					</form.Subscribe>
					<form.Field name="insurance.insuranceNotes">
						{f => (
							<Field label="Notes" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
								<textarea
									rows={2}
									value={f.state.value ?? ''}
									onChange={e => f.handleChange(e.target.value)}
									className={inputClass}
								/>
							</Field>
						)}
					</form.Field>

					<SectionHeading>Referral</SectionHeading>
					<div className="grid grid-cols-2 gap-4">
						<form.Field name="referral.dateOfReferral">
							{f => (
								<Field label="Date of Referral" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="date"
										placeholder="MM/DD/YYYY"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="referral.status">
							{f => (
								<Field label="Status" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="referral.personCallingReferral">
							{f => (
								<Field label="Person Calling Referral" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="referral.referralPhone">
							{f => (
								<Field label="Referral Phone" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="tel"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="referral.referralSource">
							{f => (
								<Field label="Referral Source" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="text"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
						<form.Field name="referral.initialTourAndIntakeDate">
							{f => (
								<Field label="Initial Tour & Intake Date" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
									<input
										type="date"
										placeholder="MM/DD/YYYY"
										value={f.state.value ?? ''}
										onChange={e => f.handleChange(e.target.value)}
										className={inputClass}
									/>
								</Field>
							)}
						</form.Field>
					</div>
					<div className="flex flex-wrap gap-4">
						<form.Field name="referral.presentlyAtHospital">
							{f => (
								<label className="flex items-center gap-2 text-sm">
									<input
										type="checkbox"
										checked={f.state.value ?? false}
										onChange={e => f.handleChange(e.target.checked)}
										className={checkboxClass}
									/>
									Presently at Hospital
								</label>
							)}
						</form.Field>
						<form.Field name="referral.transportNeeded">
							{f => (
								<label className="flex items-center gap-2 text-sm">
									<input
										type="checkbox"
										checked={f.state.value ?? false}
										onChange={e => f.handleChange(e.target.checked)}
										className={checkboxClass}
									/>
									Transport Needed
								</label>
							)}
						</form.Field>
					</div>
					<form.Field name="referral.notes">
						{f => (
							<Field label="Notes" errors={f.state.meta.isTouched ? f.state.meta.errors : []}>
								<textarea
									rows={3}
									value={f.state.value ?? ''}
									onChange={e => f.handleChange(e.target.value)}
									className={inputClass}
								/>
							</Field>
						)}
					</form.Field>
				</div>

				{/* Step 12 – Signature */}
				<div hidden={currentStep !== TOTAL_STEPS}>
					<h2 className="text-lg font-semibold">Signature</h2>
					<div className="space-y-2">
						<p className={labelClass}>Please sign below *</p>
						<form.Field name="signatureData">
							{field => (
								<SignatureCanvas
									value={field.state.value ?? ''}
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
									Signed on: {new Date(field.state.value).toLocaleDateString()}
								</p>
							) : null
						}
					</form.Field>
				</div>
			</form>
		</div>
	)
}
