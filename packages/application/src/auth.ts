import { getEnvVar } from 'better-auth'
import { magicLinkClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

export const authClient = createAuthClient({
	baseURL: getEnvVar('BETTER_AUTH_BASE_URL'),
	plugins: [magicLinkClient()],
})

export const {
	signIn,
	signUp,
	resetPassword,
	signOut,
	useSession,
	requestPasswordReset,
	getSession,
} = authClient
