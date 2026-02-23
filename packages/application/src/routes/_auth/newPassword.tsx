import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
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

    const token = new URLSearchParams(window.location.search).get("token");

    if (!token) {
        setError('Invalid password reset link')
    }

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError(null)

        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters')
            return
        }

        setIsLoading(true)

        try {
            const result = await resetPassword({
                newPassword: password,
                token: token || '',
            })

            if (result.error) {
                setError(result.error.message ?? 'Failed to reset password')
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
        <div className="flex min-h-screen items-center justify-center bg-gray-900">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 p-8">
            <div>
                <h1 className="text-2xl font-bold text-white">Set New Password</h1>
                <p className="mt-2 text-sm text-gray-400">
                    Enter your new password below
                </p>
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}

            <input
            type="password"
            placeholder="New Password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded bg-gray-800 px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            minLength={8}
            />

            <input
            type="password"
            placeholder="Confirm Password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded bg-gray-800 px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            minLength={8}
            />

            <div className="text-sm text-gray-400">
                <p>Password must:</p>
                <ul className="mt-1 list-inside list-disc space-y-1">
                    <li className={password.length >= 8 ? 'text-green-400' : ''}>
                    Be at least 8 characters long
                    </li>
                </ul>
            </div>

            <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
            {isLoading ? 'Resetting...' : 'Reset Password'}
            </button>
        </form>
        </div>
    )
}
