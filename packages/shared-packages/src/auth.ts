import type { D1Database } from '@cloudflare/workers-types'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin, magicLink } from 'better-auth/plugins'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { eq } from 'drizzle-orm'
import { getDB } from './database'
import * as schema from './db/drizzle-out/schema'
import { createLogger, getRequestId } from './index'

interface SendEmailOptions {
	to: string
	subject: string
	text: string
	html?: string
}

let cachedAuth: ReturnType<typeof createAuth> | null = null

export function getAuth(D1: D1Database): ReturnType<typeof createAuth> {
	if (!cachedAuth) {
		cachedAuth = createAuth(D1)
	}
	return cachedAuth
	// return createAuth(D1)
}

export function createAuth(d1: D1Database) {
	const db = getDB(d1)

	return betterAuth({
		database: drizzleAdapter(db, {
			provider: 'sqlite',
			schema: { ...schema },
		}),
		user: {
			additionalFields: {
				role: {
					type: 'string',
					required: true,
					defaultValue: 'role_parent',
					input: false,
				},
			},
		},
		secret: process.env.BETTER_AUTH_SECRET,
		baseURL: process.env.BETTER_AUTH_BASE_URL,
		emailAndPassword: {
			enabled: true,
			minPasswordLength: 6,
			maxPasswordLength: 6,
			sendResetPassword: async ({ user, token, url }, request) => {
				await sendEmail({
					to: user.email,
					subject: 'Reset your password',
					text: `Click the link to reset your password: ${url}`,
				})
			},
			onPasswordReset: async ({ user }, request) => {
				const users = await db
					.select()
					.from(schema.user)
					.where(eq(schema.user.email, user.email))
					.limit(1)
				console.log(`Password reset for user ${user.email}`)
			},
		},
		session: {
			expiresIn: 60 * 60 * 24, // 1 day
		},
		plugins: [
			admin(),
			tanstackStartCookies(),
			magicLink({
				sendMagicLink: async ({ email, token, url }, request) => {
					const requestId = '1234'
					// const req = ctx && 'request' in ctx ? ctx.request : undefined
					// const requestId = req ? getRequestId(req) : crypto.randomUUID()
					const logger = createLogger({ worker: 'application', requestId })
					// console.log(`Sending magic link to ${email}: ${url}`)
					logger.info(`Attempting to send magic link to ${email}: ${url}`, {
						email,
						url,
					})
					try {
						const users = await db
							.select()
							.from(schema.user)
							.where(eq(schema.user.email, email))
							.limit(1)

						const user = users[0]

						if (!user) {
							throw new Error('No user found with that email')
						}

						console.log('User found for magic link: ', user)

						if (user.role !== 'role_staff' && user.role !== 'role_admin') {
							throw new Error(
								'Verification email is only available for staff and admin accounts',
							)
						}

						await sendEmail({
							to: email,
							subject: 'Your magic login link',
							text: `Click the link to sign in: ${url}`,
						})
					} catch (err) {
						// if (err instanceof Error) {
						//   throw err
						// }
						console.error('Error sending magic link email:', err)
						// throw new Error('Failed to send verification email')
						throw new Error(
							err instanceof Error
								? err.message
								: 'Failed to send verification email',
						)
					}
				},
				disableSignUp: true,
				// expiresIn: 60 * 60 * 10, // 10 hours
				expiresIn: 60 * 5, // 5 minutes (testing)
			}),
		],
	})
}

async function sendEmail({ to, subject, text, html }: SendEmailOptions) {
	// Using Resend (recommended for Cloudflare)
	console.log(
		`Sending email to ${to} with subject "${subject}" and text: ${text}`,
	)
	const response = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
		},
		body: JSON.stringify({
			from: 'resend@brainchildeducation.com',
			to,
			subject,
			text,
			html: html || text,
		}),
	})

	if (!response.ok) {
		console.error(
			`Failed to send email: ${response.status} ${response.statusText}`,
		)
		// throw new Error(`Failed to send email: ${response.statusText}`);

		if (response.status === 401) {
			throw new Error(
				'Email service is not configured properly. Please contact support.',
			)
		} else if (response.status === 422) {
			throw new Error('Invalid email address. Please check and try again.')
		} else {
			throw new Error('Failed to send email. Please try again later.')
		}
	}

	console.log(`Email sent to ${to}`)

	return response.json()
}
