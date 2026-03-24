import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import gencare_logo from '../../assets/images/gencare_logo.jpg'
import { requestPasswordReset } from '../../auth'

export const Route = createFileRoute('/_auth/resetPassword')({
	component: ResetPasswordPage,
})

function ResetPasswordPage() {
	const [email, setEmail] = useState('')
	const [isSubmitted, setIsSubmitted] = useState(false)
	const [isLoading, setIsLoading] = useState(false)
	const [error, setError] = useState('')

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		setError('')
		setIsLoading(true)

		try {
			const result = await requestPasswordReset({
				email,
				redirectTo: `/newPassword`,
			})

			if (result.error) {
				throw new Error('Failed to send reset email')
			}

			setIsSubmitted(true)
		} catch (err) {
			setError(err instanceof Error ? err.message : 'An error occurred')
		} finally {
			setIsLoading(false)
		}
	}

	if (isSubmitted) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background px-4">
				<div className="w-full max-w-sm">
					<div className="mb-8 flex flex-col items-center text-center">
						<img
							src={gencare_logo}
							alt="GenCare"
							className="h-16 w-auto rounded-lg object-contain"
						/>
					</div>
					<div className="rounded-xl border border-border bg-card p-8 shadow-sm space-y-4 text-center">
						<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary/10">
							<svg
								className="h-7 w-7 text-secondary"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
								aria-hidden="true"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2}
									d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
								/>
							</svg>
						</div>
						<h2 className="text-xl font-bold text-foreground">
							Check your email
						</h2>
						<p className="text-sm text-muted-foreground">
							We've sent a PIN reset link to{' '}
							<span className="font-medium text-foreground">{email}</span>
						</p>
						<Link
							to="/login"
							className="inline-block text-sm font-medium text-secondary hover:underline"
						>
							← Back to sign in
						</Link>
					</div>
				</div>
			</div>
		)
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
						Reset your PIN
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Enter your email and we'll send you a reset link.
					</p>
				</div>

				<div className="rounded-xl border border-border bg-card p-8 shadow-sm">
					<form className="space-y-4" onSubmit={handleSubmit}>
						<label htmlFor="email" className="sr-only">
							Email address
						</label>
						<input
							id="email"
							name="email"
							type="email"
							autoComplete="email"
							required
							value={email}
							onChange={e => setEmail(e.target.value)}
							placeholder="Email address"
							className="w-full rounded-lg border border-border bg-muted px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
						/>

						{error && (
							<p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
								{error}
							</p>
						)}

						<button
							type="submit"
							disabled={isLoading}
							className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
						>
							{isLoading ? 'Sending...' : 'Send reset link'}
						</button>
					</form>

					<p className="mt-5 text-center text-sm text-muted-foreground">
						<Link
							to="/login"
							className="font-medium text-secondary hover:underline"
						>
							← Back to sign in
						</Link>
					</p>
				</div>
			</div>
		</div>
	)
}
