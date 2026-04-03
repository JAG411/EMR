import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { getDB } from '@start-concepts/shared-packages/database'
import { listPatients } from '@start-concepts/shared-packages/db/patients'
import { readForm } from '@start-concepts/shared-packages/permissions/forms'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { authMiddleware } from '../middleware/auth'
import { Button } from '../components/ui/button'

const loadPatientsFn = createServerFn()
	.middleware([authMiddleware])
	.handler(async () => {
		const auth = getAuth(env.DB)
		const session = await auth.api.getSession({ headers: getRequestHeaders() })
		const db = getDB(env.DB)
		const canRead = await readForm(db, session?.user ?? null)
		if (!canRead) throw redirect({ to: '/dashboard' })
		return listPatients(db)
	})

export const Route = createFileRoute('/patients')({
	component: PatientsPage,
	loader: async () => loadPatientsFn(),
})

type PatientRow = Awaited<ReturnType<typeof listPatients>>[number]

function formatDate(value: Date | string | null | undefined) {
	if (!value) return '—'
	const d = typeof value === 'string' ? new Date(value) : value
	return d.toLocaleDateString('en-US', {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
	})
}

function PatientRow({ patient }: { patient: PatientRow }) {
	return (
		<tr className="border-t border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20">
			<td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
				{patient.lastName}, {patient.firstName}
			</td>
			<td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
				{patient.dateOfBirth ? formatDate(patient.dateOfBirth) : '—'}
			</td>
			<td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
				{patient.medicaidNumber ?? '—'}
			</td>
			<td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
				{patient.startOfCare ? (
					formatDate(patient.startOfCare)
				) : (
					<span className="text-zinc-400 dark:text-zinc-600">Not set</span>
				)}
			</td>
			<td className="px-4 py-3 text-zinc-500 dark:text-zinc-500 text-sm">
				{formatDate(patient.createdAt)}
			</td>
		</tr>
	)
}

function PatientsPage() {
	const patients = Route.useLoaderData() as PatientRow[]

	return (
		<div className="p-8 max-w-7xl mx-auto">
			<div className="flex items-center justify-between mb-6">
				<div>
					<h1 className="text-2xl font-semibold">Patients</h1>
					<p className="text-sm text-zinc-500 mt-1">
						All intake forms submitted to GenCare Kids.
					</p>
				</div>
				<Button href="/writeForm">New Intake</Button>
			</div>

			{patients.length === 0 ? (
				<div className="rounded-xl border border-zinc-200 dark:border-zinc-700 py-20 text-center">
					<p className="text-zinc-500 dark:text-zinc-400 text-sm">
						No patient records yet.
					</p>
					<div className="mt-4">
						<Button href="/writeForm">Create first intake</Button>
					</div>
				</div>
			) : (
				<div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700">
					<table className="w-full text-sm">
						<thead>
							<tr className="border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50">
								<th className="px-4 py-3 text-left font-medium text-zinc-500">
									Name
								</th>
								<th className="px-4 py-3 text-left font-medium text-zinc-500">
									Date of Birth
								</th>
								<th className="px-4 py-3 text-left font-medium text-zinc-500">
									Medicaid #
								</th>
								<th className="px-4 py-3 text-left font-medium text-zinc-500">
									Start of Care
								</th>
								<th className="px-4 py-3 text-left font-medium text-zinc-500">
									Created
								</th>
							</tr>
						</thead>
						<tbody>
							{patients.map(patient => (
								<PatientRow key={patient.id} patient={patient} />
							))}
						</tbody>
					</table>
					<div className="px-4 py-2 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-400 text-right">
						{patients.length} {patients.length === 1 ? 'record' : 'records'}
					</div>
				</div>
			)}
		</div>
	)
}
