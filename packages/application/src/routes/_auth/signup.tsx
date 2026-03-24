import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import PinInput from '@/components/PinInput'
import gencare_logo from '../../assets/images/gencare_logo.jpg'
import { signUp } from '../../auth'

export const Route = createFileRoute('/_auth/signup')({
	component: SignupPage,
})

function SignupPage() {
	const navigate = useNavigate()
	const [error, setError] = useState<string | null>(null)
	const [isLoading, setIsLoading] = useState(false)

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		setIsLoading(true)
		e.preventDefault()
		setError(null)
		const formData = new FormData(e.currentTarget)

		const result = await signUp.email({
			name: formData.get('name') as string,
			email: formData.get('email') as string,
			password: formData.get('password') as string,
		})

		setIsLoading(false)

		if (result.error) {
			setError(result.error.message ?? null)
		} else {
			navigate({ to: '/login' })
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
						Create an account
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Join GenCare today
					</p>
				</div>

				<div className="rounded-xl border border-border bg-card p-8 shadow-sm">
					<form onSubmit={handleSubmit} className="space-y-4">
						{error && (
							<p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
								{error}
							</p>
						)}
						<input
							name="name"
							type="text"
							placeholder="Full name"
							required
							className="w-full rounded-lg border border-border bg-muted px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
						/>
						<input
							name="email"
							type="email"
							placeholder="Email address"
							required
							className="w-full rounded-lg border border-border bg-muted px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
						/>
						<PinInput name="password" />
						<button
							type="submit"
							disabled={isLoading}
							className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
						>
							{isLoading ? 'Creating account...' : 'Create Account'}
						</button>
					</form>

					<p className="mt-5 text-center text-sm text-muted-foreground">
						Already have an account?{' '}
						<Link
							to="/login"
							className="font-medium text-secondary hover:underline"
						>
							Sign in
						</Link>
					</p>
				</div>
			</div>
		</div>
	)
}
