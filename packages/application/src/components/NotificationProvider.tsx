import { env } from 'cloudflare:workers'
import { getAuth } from '@start-concepts/shared-packages/auth'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { authMiddleware } from '../middleware/auth'

type AppEnv = typeof env & {
	DATA_SERVICE: Fetcher
	DATA_SERVICE_WS_URL: string
	INTERNAL_SECRET: string
}

export interface Notification {
	id: string
	userId: string
	type: string
	title: string
	message: string
	isRead: boolean
	createdAt: string
}

// ─── Server functions ─────────────────────────────────────────────────────────

const getWsInitFn = createServerFn()
	.middleware([authMiddleware])
	.handler(async () => {
		const appEnv = env as AppEnv
		const auth = getAuth(env.DB)
		const headers = getRequestHeaders()
		const session = await auth.api.getSession({ headers })
		const userId = session?.user?.id ?? ''

		const [ticketRes, notifRes, countRes] = await Promise.all([
			appEnv.DATA_SERVICE.fetch('https://internal/ws-ticket', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-Internal-Secret': appEnv.INTERNAL_SECRET,
				},
				body: JSON.stringify({
					userId,
					ip_address:
						headers['cf-connecting-ip'] ??
						headers['x-forwarded-for'] ??
						undefined,
					user_agent: headers['user-agent'] ?? undefined,
				}),
			}),
			appEnv.DATA_SERVICE.fetch(
				`https://internal/notifications?userId=${encodeURIComponent(userId)}`,
				{
					headers: { 'X-Internal-Secret': appEnv.INTERNAL_SECRET },
				},
			),
			appEnv.DATA_SERVICE.fetch(
				`https://internal/notifications/unreadCount?userId=${encodeURIComponent(userId)}`,
				{
					headers: { 'X-Internal-Secret': appEnv.INTERNAL_SECRET },
				},
			),
		])

		const { ticket } = (await ticketRes.json()) as { ticket: string }
		const notifications = (await notifRes.json()) as Notification[]
		const { count } = (await countRes.json()) as { count: number }

		return {
			ticket,
			wsUrl: appEnv.DATA_SERVICE_WS_URL,
			notifications,
			unreadCount: count,
		}
	})

const markAsReadFn = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.inputValidator((d: { notifId: string }) => d)
	.handler(async ({ data }) => {
		const appEnv = env as AppEnv
		const auth = getAuth(env.DB)
		const session = await auth.api.getSession({ headers: getRequestHeaders() })
		const userId = session?.user?.id ?? ''
		await appEnv.DATA_SERVICE.fetch('https://internal/notifications/read', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'X-Internal-Secret': appEnv.INTERNAL_SECRET,
			},
			body: JSON.stringify({ notifId: data.notifId, userId }),
		})
	})

// ─── Context ──────────────────────────────────────────────────────────────────

const NotificationContext = createContext<{
	notifications: Notification[]
	unreadCount: number
	markAsRead: (notifId: string) => void
} | null>(null)

export function useNotifications() {
	const ctx = useContext(NotificationContext)
	if (!ctx)
		throw new Error('useNotifications must be used inside NotificationProvider')
	return ctx
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function NotificationProvider({
	children,
}: {
	children: React.ReactNode
}) {
	const [notifications, setNotifications] = useState<Notification[]>([])
	const [unreadCount, setUnreadCount] = useState(0)
	const wsRef = useRef<WebSocket | null>(null)

	useEffect(() => {
		let cancelled = false

		getWsInitFn()
			.then(({ ticket, wsUrl, notifications, unreadCount }) => {
				if (cancelled) return
				setNotifications(notifications)
				setUnreadCount(unreadCount)

				const ws = new WebSocket(`${wsUrl}?ticket=${ticket}`)
				wsRef.current = ws

				ws.addEventListener('message', event => {
					const payload = JSON.parse(event.data)
					if (payload.event === 'notification') {
						setNotifications(prev => [payload.data, ...prev])
						setUnreadCount(c => c + 1)
					}
				})
			})
			.catch(() => {
				// Not logged in or on an auth page — no-op
			})

		return () => {
			cancelled = true
			wsRef.current?.close()
			wsRef.current = null
		}
	}, [])

	const markAsRead = async (notifId: string) => {
		setNotifications(prev =>
			prev.map(n => (n.id === notifId ? { ...n, isRead: true } : n)),
		)
		setUnreadCount(c => Math.max(0, c - 1))
		await markAsReadFn({ data: { notifId } }).catch(() => {})
	}

	return (
		<NotificationContext.Provider
			value={{ notifications, unreadCount, markAsRead }}
		>
			{children}
		</NotificationContext.Provider>
	)
}
