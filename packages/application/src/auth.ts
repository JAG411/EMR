import { createAuthClient } from 'better-auth/react'
import { getEnvVar } from 'better-auth'
import { magicLinkClient } from 'better-auth/client/plugins'

export const authClient = createAuthClient({
	baseURL: getEnvVar('BETTER_AUTH_BASE_URL'),
    plugins: [
        magicLinkClient()
    ]
})

export const { signIn, signUp, resetPassword, signOut, useSession, requestPasswordReset } = authClient