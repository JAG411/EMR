import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import PinInput from '@/components/PinInput'
import gencare_logo from '../../assets/images/gencare_logo.jpg'
import { signIn } from '../../auth'

export const Route = createFileRoute('/_auth/login')({
	component: LoginPage,
})

function LoginPage() {
	const navigate = useNavigate()
	const [error, setError] = useState<string | null>(null)
	const [role, setRole] = useState<'parent' | 'staff'>('parent')
	const [isLoading, setIsLoading] = useState(false)
	const [sentEmail, setSentEmail] = useState(false)

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault()
		setError(null)
		setIsLoading(true)
		const formData = new FormData(e.currentTarget)

		try {
			// if (role === 'staff') {
			// 	const result = await signIn.magicLink(
			// 		{
			// 			email: formData.get('email') as string,
			// 			callbackURL: '/dashboard',
			// 		},
			// 		{
			// 			onError: err => {
			// 				console.error('Error during magic link sign-in:', err)
			// 				setError(
			// 					err instanceof Error
			// 						? err.message
			// 						: 'An unexpected error occurred. Please try again.',
			// 				)
			// 			},
			// 			onSuccess: () => {
			// 				setSentEmail(true)
			// 			},
			// 		},
			// 	)
			// } else {
			const result = await signIn.email({
				email: formData.get('email') as string,
				password: formData.get('password') as string,
			})

			if (result.error) {
				setError(result.error.message ?? null)
			} else {
				navigate({ to: '/dashboard' })
			}
			// }
		} catch (err) {
			setError('An unexpected error occurred. Please try again.')
		} finally {
			setIsLoading(false)
		}
	}

	return (
		<div className="flex min-h-screen items-center justify-center bg-background px-4">
			<div className="w-full max-w-sm">
				{/* Brand header */}
				<div className="mb-8 flex flex-col items-center text-center">
					<img
						src={gencare_logo}
						alt="GenCare"
						className="h-16 w-auto rounded-lg object-contain"
					/>
					<h1 className="mt-4 text-2xl font-bold text-foreground">
						Welcome back
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Sign in to your GenCare account
					</p>
				</div>

				<div className="rounded-xl border border-border bg-card p-8 shadow-sm space-y-5">
					{/* Role selector */}
					<div className="flex gap-1 rounded-lg bg-muted p-1">
						<button
							type="button"
							onClick={() => setRole('parent')}
							className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-all ${
								role === 'parent'
									? 'bg-primary text-primary-foreground shadow-sm'
									: 'text-muted-foreground hover:text-foreground'
							}`}
						>
							Parent
						</button>
						<button
							type="button"
							onClick={() => setRole('staff')}
							className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-all ${
								role === 'staff'
									? 'bg-primary text-primary-foreground shadow-sm'
									: 'text-muted-foreground hover:text-foreground'
							}`}
						>
							Staff
						</button>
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

						{role === 'parent' && (
							<>
								<PinInput name="password" />
								<p className="text-right text-sm text-muted-foreground">
									<Link
										to="/resetPassword"
										className="text-accent hover:underline font-medium"
									>
										Forgotten PIN?
									</Link>
								</p>
							</>
						)}

						{role === 'staff' && sentEmail ? (
							<button
								type="button"
								className="w-full rounded-lg bg-secondary px-4 py-2.5 text-sm font-semibold text-secondary-foreground transition-opacity hover:opacity-90"
								onClick={() => navigate({ to: '/resendEmail' })}
							>
								Resend Email
							</button>
						) : (
							<button
								type="submit"
								disabled={isLoading}
								className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
							>
								{isLoading
									? 'Please wait...'
									: role === 'staff'
										? 'Send Magic Link'
										: 'Sign In'}
							</button>
						)}
					</form>

					{role === 'parent' && (
						<p className="text-center text-sm text-muted-foreground">
							Don't have an account?{' '}
							<Link
								to="/signup"
								className="font-medium text-secondary hover:underline"
							>
								Sign up
							</Link>
						</p>
					)}
				</div>
			</div>
		</div>
	)
}
