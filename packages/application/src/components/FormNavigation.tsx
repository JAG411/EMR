import clsx from 'clsx'
import { FORM_STEPS } from '../lib/formSteps'

interface FormNavigationProps {
	currentStep: number
	onStepChange: (step: number) => void
	canProceed: boolean
	isSubmitting: boolean
}

export function FormNavigation({
	currentStep,
	onStepChange,
	canProceed,
	isSubmitting,
}: FormNavigationProps) {
	return (
		<div className="mb-8">
			{/* Step indicators */}
			<div className="flex gap-2 mb-6">
				{FORM_STEPS.map(step => (
					<button
						key={step.id}
						type="button"
						onClick={() => onStepChange(step.id)}
						className={clsx(
							'flex-1 flex flex-col items-center gap-1 rounded-lg border-2 p-3 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-40',
							step.id === currentStep &&
								'border-blue-500 bg-blue-50 dark:bg-blue-950/30',
							// step.id < currentStep &&
							// 	'border-green-500 bg-green-50 dark:bg-green-950/30',
							step.id > currentStep &&
								'border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900',
						)}
					>
						<span
							className={clsx(
								'flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold',
								step.id === currentStep && 'bg-blue-500 text-white',
								// step.id < currentStep && 'bg-green-500 text-white',
								step.id > currentStep &&
									'bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300',
							)}
						>
							{/* {step.id < currentStep ? '✓' : step.id} */}
							{step.id}
						</span>
						<span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 hidden sm:block">
							{step.title}
						</span>
					</button>
				))}
			</div>

			{/* Navigation buttons */}
			<div className="flex justify-between gap-3">
				{currentStep > 1 ? (
					<button
						type="button"
						onClick={() => onStepChange(currentStep - 1)}
						className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
					>
						Previous
					</button>
				) : (
					<div />
				)}

				{currentStep < FORM_STEPS.length ? (
					<button
						type="button"
						onClick={() => onStepChange(currentStep + 1)}
						disabled={!canProceed}
						className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Next
					</button>
				) : (
					<button
						type="submit"
						disabled={!canProceed || isSubmitting}
						className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
					>
						{isSubmitting ? 'Submitting...' : 'Submit Form'}
					</button>
				)}
			</div>
		</div>
	)
}
