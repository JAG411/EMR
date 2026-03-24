import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import PinInput from '@/components/PinInput'
import gencare_logo from '../../assets/images/gencare_logo.jpg'
import { resetPassword } from '../../auth'

export const Route = createFileRoute('/_auth/newPassword')({
	component: RouteComponent,
})

function RouteComponent() {
	const navigate = useNavigate()
	const [error, setError] = useState<string | null>(null)
	const [isLoading, setIsLoading] = useState(false)
	const [password, setPassword] = useState('')
	const [confirmPassword, setConfirmPassword] = useState('')

	const token = new URLSearchParams(window.location.search).get('token')

	if (!token) {
		setError('Invalid password reset link')
	}

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault()
		setError(null)

		if (password !== confirmPassword) {
			setError('PINs do not match')
			return
		}

		if (password.length < 6) {
			setError('Please enter a complete 6-digit PIN')
			return
		}

		setIsLoading(true)

		try {
			const result = await resetPassword({
				newPassword: password,
				token: token || '',
			})

			if (result.error) {
				setError(result.error.message ?? 'Failed to reset PIN')
			} else {
				navigate({ to: '/login' })
			}
		} catch (err) {
			setError('An unexpected error occurred. Please try again.')
		} finally {
			setIsLoading(false)
		}
	}

	return (
		<div className="flex min-h-screen items-center justify-center bg-background px-4">
			<div className="w-full max-w-sm">
				<div className="mb-8 flex flex-col items-center text-center">
					<img
						src={gencare_logo}
						alt="GenCare"
						className="h-16 w-auto rounded-lg object-contain"
					/>
					<h1 className="mt-4 text-2xl font-bold text-foreground">
						Set new PIN
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Enter your new 6-digit PIN below
					</p>
				</div>

				<div className="rounded-xl border border-border bg-card p-8 shadow-sm">
					<form onSubmit={handleSubmit} className="space-y-5">
						{error && (
							<p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
								{error}
							</p>
						)}

						<div className="space-y-1">
							<p className="text-sm font-medium text-muted-foreground">
								New PIN
							</p>
							<PinInput onChange={setPassword} />
						</div>

						<div className="space-y-1">
							<p className="text-sm font-medium text-muted-foreground">
								Confirm PIN
							</p>
							<PinInput name="confirmPassword" onChange={setConfirmPassword} />
						</div>

						<button
							type="submit"
							disabled={isLoading}
							className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
						>
							{isLoading ? 'Resetting...' : 'Reset PIN'}
						</button>
					</form>
				</div>
			</div>
		</div>
	)
}
