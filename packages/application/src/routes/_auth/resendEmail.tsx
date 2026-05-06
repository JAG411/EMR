import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import gencare_logo from '../../assets/images/gencare_logo.jpg'
import { signIn } from '../../auth'

export const Route = createFileRoute('/_auth/resendEmail')({
	component: ResendEmailPage,
})

const BASE_COOLDOWN = 60
const MAX_COOLDOWN = 600

function ResendEmailPage() {
	const [isLoading, setIsLoading] = useState(false)
	const [sentEmail, setSentEmail] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [cooldownRemaining, setCooldownRemaining] = useState(0)
	const [sendCount, setSendCount] = useState(0)

	useEffect(() => {
		if (cooldownRemaining > 0) {
			const timer = setTimeout(() => {
				setCooldownRemaining(cooldownRemaining - 1)
			}, 1000)
			return () => clearTimeout(timer)
		}
	}, [cooldownRemaining])

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault()
		setError(null)
		setIsLoading(true)

		const formData = new FormData(e.currentTarget)

		try {
			const result = await signIn.magicLink({
				email: formData.get('email') as string,
				callbackURL: '/dashboard',
			})

			if (result.error) {
				setError(result.error.message ?? null)
			} else {
				const nextCount = sendCount + 1
				setSendCount(nextCount)
				setSentEmail(true)
				setCooldownRemaining(
					Math.min(BASE_COOLDOWN * 2 ** (nextCount - 1), MAX_COOLDOWN),
				)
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
				</div>

				<div className="rounded-xl border border-border bg-card p-8 shadow-sm">
					{!sentEmail ? (
						<>
							<div className="mb-5 space-y-1 text-center">
								<h1 className="text-2xl font-bold text-foreground">
									Resend Magic Link
								</h1>
								<p className="text-sm text-muted-foreground">
									Enter your email and we'll send you a new sign-in link.
								</p>
							</div>

							<form onSubmit={handleSubmit} className="space-y-4">
								{error && (
									<p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
										{error}
									</p>
								)}

								<input
									name="email"
									type="email"
									placeholder="Email address"
									required
									className="w-full rounded-lg border border-border bg-muted px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
								/>

								<button
									type="submit"
									disabled={isLoading || cooldownRemaining > 0}
									className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
								>
									{isLoading
										? 'Sending...'
										: cooldownRemaining > 0
											? `Wait ${cooldownRemaining}s`
											: 'Send Magic Link'}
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
						</>
					) : (
						<div className="space-y-4 text-center">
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
										d="M5 13l4 4L19 7"
									/>
								</svg>
							</div>

							<h1 className="text-xl font-bold text-foreground">
								Check your email
							</h1>

							<p className="text-sm text-muted-foreground">
								Click the link in the email to sign in. The link will expire in
								10 hours.
							</p>

							<div className="space-y-2 pt-2">
								<p className="text-sm text-muted-foreground">
									Didn't receive the email?
								</p>
								<button
									type="button"
									onClick={() => {
										setSentEmail(false)
										setError(null)
									}}
									disabled={cooldownRemaining > 0}
									className="text-sm font-medium text-accent hover:underline disabled:cursor-not-allowed disabled:opacity-50"
								>
									{cooldownRemaining > 0
										? `Try again in ${cooldownRemaining}s`
										: 'Try again'}
								</button>
							</div>

							<div className="border-t border-border pt-4">
								<Link
									to="/login"
									className="text-sm font-medium text-secondary hover:underline"
								>
									← Back to sign in
								</Link>
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}
