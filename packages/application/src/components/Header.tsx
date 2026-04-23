import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { useState } from 'react'
import gencare_logo from '../assets/images/gencare_logo.jpg'
import { signOut } from '../auth'
import { NotificationBell } from './NotificationBell'
import { ThemeToggle } from './theme-toggle'


export default function Header() {
	const router = useRouterState()
	const currentPath = router.location.pathname
	const navigate = useNavigate()
	const [isSigningOut, setIsSigningOut] = useState(false)

	const isAuthPage =
		currentPath === '/login' ||
		currentPath === '/signup' ||
		currentPath === '/reset-password' ||
		currentPath === '/new-password' ||
		currentPath === '/resend-email'
	const showLoginLink = isAuthPage
	const showSignOutButton = !isAuthPage

	const handleSignOut = async () => {
		setIsSigningOut(true)
		try {
			await signOut()
			navigate({ to: '/login' })
		} catch (err) {
			console.error('Error signing out:', err)
		} finally {
			setIsSigningOut(false)
		}
	}

	return (
		<header className="p-4 flex items-center bg-gray-800 text-white shadow-lg">
			<button onClick={() => navigate({ to: '/dashboard' })} type="button">
				<img
					src={gencare_logo}
					alt="GenCare Logo"
					className="h-12 w-32 ml-4 mr-4"
				/>
			</button>
			<ThemeToggle />
			{showLoginLink && (
				<Link
					to="/login"
					className="ml-4 text-lg font-medium hover:text-gray-300"
				>
					Login
				</Link>
			)}
			{showSignOutButton && (
				<div className="ml-auto flex items-center gap-2">
					<NotificationBell />
					{/* biome-ignore lint/a11y/useButtonType: sign-out button does not need an explicit type */}
					<button
						onClick={handleSignOut}
						disabled={isSigningOut}
						className="text-lg font-medium hover:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{isSigningOut ? 'Signing out...' : 'Sign Out'}
					</button>
				</div>
			)}
		</header>
	)
}
