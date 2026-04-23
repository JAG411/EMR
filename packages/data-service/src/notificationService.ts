import { DurableObject } from 'cloudflare:workers'
import { getWorkerAuth } from '@start-concepts/shared-packages/worker-auth'
import type { Env } from './env'

export type NotificationType = 'stale_form' | string

export interface Notification {
	id: string
	userId: string
	type: string
	title: string
	message: string
	isRead: boolean
	createdAt: string
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url)

		const getNotifStub = () => {
			const id = env.NotificationService.idFromName('main')
			return env.NotificationService.get(id)
		}

		const getIntakeFormStub = (formId: string) => {
			const id = env.IntakeFormDO.idFromName(`form:${formId}`)
			return env.IntakeFormDO.get(id)
		}

        const authenticateUser = async (): Promise<string | Response> => {
            const userId = await getUserIdFromRequest(request, env)
            if (!userId) {
                return new Response('Unauthorized', { status: 401 })
            }
            return userId
        }

		if (request.headers.get('Upgrade') === 'websocket') {
			const stub = env.NotificationService.get(
				env.NotificationService.idFromName('main'),
			)
			return stub.fetch(request)
		}

		if (url.pathname === '/notifications' && request.method === 'GET') {
			const internalSecret = request.headers.get('X-Internal-Secret')
			let userId: string
			if (internalSecret === env.INTERNAL_SECRET) {
				userId = url.searchParams.get('userId') ?? ''
				if (!userId) return new Response('userId required', { status: 400 })
			} else {
				const result = await authenticateUser()
				if (result instanceof Response) return result
				userId = result
			}
			const internalUrl = new URL(request.url)
			internalUrl.searchParams.set('userId', userId)
			return getNotifStub().fetch(new Request(internalUrl, request))
		}

		if (url.pathname === '/notify' && request.method === 'POST') {
			const internalSecret = request.headers.get('X-Internal-Secret')
            if (internalSecret !== env.INTERNAL_SECRET) {
                return new Response('Forbidden', { status: 403 })
            }
            return getNotifStub().fetch(request)
		}

		if (url.pathname === '/notifications/read' && request.method === 'POST') {
			const internalSecret = request.headers.get('X-Internal-Secret')
			let notifId: string
			let userId: string
			if (internalSecret === env.INTERNAL_SECRET) {
				const body = await request.json<{ notifId: string; userId: string }>()
				notifId = body.notifId
				userId = body.userId
			} else {
				const result = await authenticateUser()
				if (result instanceof Response) return result
				userId = result
				const body = await request.json<{ notifId: string }>()
				notifId = body.notifId
			}
			return getNotifStub().fetch(new Request(request.url, {
				method: 'POST',
				body: JSON.stringify({ notifId, userId }),
				headers: { 'Content-Type': 'application/json' },
			}))
		}

		if (
			url.pathname === '/notifications/unreadCount' &&
			request.method === 'GET'
		) {
			const internalSecret = request.headers.get('X-Internal-Secret')
			let userId: string
			if (internalSecret === env.INTERNAL_SECRET) {
				userId = url.searchParams.get('userId') ?? ''
				if (!userId) return new Response('userId required', { status: 400 })
			} else {
				const result = await authenticateUser()
				if (result instanceof Response) return result
				userId = result
			}
			const internalUrl = new URL(request.url)
			internalUrl.searchParams.set('userId', userId)
			return getNotifStub().fetch(new Request(internalUrl, request))
		}

		if (url.pathname === '/ws-ticket' && request.method === 'POST') {
			const internalSecret = request.headers.get('X-Internal-Secret')
			if (internalSecret !== env.INTERNAL_SECRET) {
				return new Response('Forbidden', { status: 403 })
			}
			const ip_address = request.headers.get('CF-Connecting-IP') ?? undefined
			const user_agent = request.headers.get('User-Agent') ?? undefined
			const { userId } = await request.json<{ userId: string }>()
			return getNotifStub().fetch(new Request('https://internal/ws-ticket', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ userId, ip_address, user_agent }),
			}))
		}

		if (url.pathname.startsWith('/intake-form/')) {
			const formId = url.searchParams.get('formId')
			if (!formId) {
				return new Response('formId is required', { status: 400 })
			}
			return getIntakeFormStub(formId).fetch(request)
		}

		return new Response('data-service OK')
	},
}

export class NotificationService extends DurableObject<Env> {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env)
		// Initialize the local SQLite table on first boot
		ctx.blockConcurrencyWhile(async () => {
			ctx.storage.sql.exec(`
				CREATE TABLE IF NOT EXISTS notifications (
					id         TEXT    PRIMARY KEY,
					userId     TEXT    NOT NULL,
					type       TEXT    NOT NULL,
					title      TEXT    NOT NULL,
					message    TEXT    NOT NULL,
					isRead     INTEGER NOT NULL DEFAULT 0,
					created_at INTEGER NOT NULL
				);

				CREATE TABLE IF NOT EXISTS ws_tickets (
					ticket      TEXT    PRIMARY KEY,
					userId      TEXT    NOT NULL,
					issued_at   INTEGER NOT NULL,
					expires_at  INTEGER NOT NULL,
					redeemed_at INTEGER,
					ip_address  TEXT,
					user_agent  TEXT
				);

				CREATE TABLE IF NOT EXISTS ws_connections (
					id                TEXT    PRIMARY KEY,
					userId            TEXT    NOT NULL,
					ticket            TEXT    NOT NULL,
					connected_at      INTEGER NOT NULL,
					disconnected_at   INTEGER,
					disconnect_code   INTEGER,
					disconnect_reason TEXT,
					ip_address        TEXT
				)
			`)
		})
	}

	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url)

		if (request.headers.get('Upgrade') === 'websocket') {
			return this.handleWebSocket(request)
		}

		// if (url.pathname === "/init") {
		// 	const current = await this.ctx.storage.getAlarm();
		// 	if (!current) {
		// 		await this.ctx.storage.setAlarm(Date.now() + 1000 * 60 * 60);
		// 	}
		// 	return new Response("Notification service initialized");
		// }

		if (url.pathname === '/notify' && request.method === 'POST') {
			const body = await request.json<Omit<Notification, 'id' | 'createdAt'>>()
			const notification = this.saveAndBroadcast(body)
			return Response.json(notification)
		}

		if (url.pathname === '/notifications' && request.method === 'GET') {
			const userId = url.searchParams.get('userId') ?? ''
			const notifications = this.getNotifications(userId)
			return Response.json(notifications)
		}

		if (url.pathname === '/notifications/read' && request.method === 'POST') {
			const { notifId, userId } = await request.json<{
				notifId: string
				userId: string
			}>()
			this.markAsRead(notifId, userId)
			return new Response('OK')
		}

		if (
			url.pathname === '/notifications/unreadCount' &&
			request.method === 'GET'
		) {
			const userId = url.searchParams.get('userId') ?? ''
			const count = this.getUnreadCount(userId)
			return Response.json({ count })
		}

		if (url.pathname === '/ws-ticket' && request.method === 'POST') {
			const { userId, ip_address, user_agent } = await request.json<{
				userId: string
				ip_address?: string
				user_agent?: string
			}>()
			const ticket = this.issueTicket(userId, ip_address, user_agent)
			return Response.json({ ticket })
		}

		return new Response('Not found', { status: 404 })
	}

	saveAndBroadcast(
		input: Omit<Notification, 'id' | 'createdAt'>,
	): Notification {
		const now = new Date()
		const notification: Notification = {
			...input,
			id: crypto.randomUUID(),
			createdAt: now.toISOString(),
		}

		this.ctx.storage.sql.exec(
			`
			INSERT INTO notifications (id, userId, type, title, message, isRead, created_at)
			VALUES (?, ?, ?, ?, ?, ?, ?)
		`,
			notification.id,
			notification.userId,
			notification.type,
			notification.title,
			notification.message,
			notification.isRead ? 1 : 0,
			Math.floor(now.getTime() / 1000),
		)

		this.broadcastToUser(notification.userId, {
			event: 'notification',
			data: notification,
		})

		return notification
	}

	private getNotifications(userId: string): Notification[] {
		return this.ctx.storage.sql
			.exec(
				`
			SELECT id, userId, type, title, message, isRead, created_at
			FROM notifications
			WHERE userId = ?
			ORDER BY created_at DESC
		`,
				userId,
			)
			.toArray()
			.map(row => ({
				id: row.id as string,
				userId: row.userId as string,
				type: row.type as string,
				title: row.title as string,
				message: row.message as string,
				isRead: row.isRead === 1,
				createdAt: new Date((row.created_at as number) * 1000).toISOString(),
			}))
	}

	private markAsRead(notifId: string, userId: string): void {
		this.ctx.storage.sql.exec(
			`
			UPDATE notifications SET isRead = 1 WHERE id = ? AND userId = ?
		`,
			notifId,
			userId,
		)
	}

	private getUnreadCount(userId: string): number {
		const result = this.ctx.storage.sql
			.exec(
				`
			SELECT COUNT(*) as count FROM notifications
			WHERE userId = ? AND isRead = 0
		`,
				userId,
			)
			.toArray()[0]
		return result ? (result.count as number) : 0
	}

	private issueTicket(
		userId: string,
		ip_address?: string,
		user_agent?: string,
	): string {
		const ticket = crypto.randomUUID()
		const now = Math.floor(Date.now() / 1000)
		this.ctx.storage.sql.exec(
			`INSERT INTO ws_tickets (ticket, userId, issued_at, expires_at, ip_address, user_agent)
			 VALUES (?, ?, ?, ?, ?, ?)`,
			ticket,
			userId,
			now,
			now + 30, // 30-second window to open the WebSocket
			ip_address ?? null,
			user_agent ?? null,
		)
		return ticket
	}

	private redeemTicket(ticket: string): string | null {
		const now = Math.floor(Date.now() / 1000)
		const rows = this.ctx.storage.sql
			.exec(
				`SELECT userId FROM ws_tickets
				 WHERE ticket = ? AND redeemed_at IS NULL AND expires_at > ?`,
				ticket,
				now,
			)
			.toArray()
		if (!rows[0]) return null
		this.ctx.storage.sql.exec(
			`UPDATE ws_tickets SET redeemed_at = ? WHERE ticket = ?`,
			now,
			ticket,
		)
		return rows[0].userId as string
	}

	private handleWebSocket(request: Request): Response {
		const url = new URL(request.url)
		const ticket = url.searchParams.get('ticket')

		if (!ticket) {
			return new Response('Missing ticket', { status: 401 })
		}

		const userId = this.redeemTicket(ticket)
		if (!userId) {
			return new Response('Invalid or expired ticket', { status: 401 })
		}

		const connectionId = crypto.randomUUID()
		const ip = request.headers.get('CF-Connecting-IP') ?? null

		this.ctx.storage.sql.exec(
			`INSERT INTO ws_connections (id, userId, ticket, connected_at, ip_address)
			 VALUES (?, ?, ?, ?, ?)`,
			connectionId,
			userId,
			ticket,
			Math.floor(Date.now() / 1000),
			ip,
		)

		const [client, server] = Object.values(new WebSocketPair())
		// Store connectionId in the socket's attachment so we can look it up on close
		this.ctx.acceptWebSocket(server, [userId, connectionId])

		return new Response(null, { status: 101, webSocket: client })
	}

	async webSocketMessage(
		ws: WebSocket,
		message: string | ArrayBuffer,
	): Promise<void> {
		ws.send(JSON.stringify({ type: 'ack', received: message }))
	}

	async webSocketClose(
		ws: WebSocket,
		code: number,
		reason: string,
	): Promise<void> {
		const tags = this.ctx.getTags(ws)
		const connectionId = tags[1] // [userId, connectionId]
		if (connectionId) {
			this.ctx.storage.sql.exec(
				`UPDATE ws_connections
				 SET disconnected_at = ?, disconnect_code = ?, disconnect_reason = ?
				 WHERE id = ?`,
				Math.floor(Date.now() / 1000),
				code,
				reason || null,
				connectionId,
			)
		}
		ws.close(code, reason)
	}

	async webSocketError(_ws: WebSocket, error: Error): Promise<void> {
		console.error('WebSocket error:', error)
	}

	private broadcastToUser(userId: string, payload: object): void {
		const msg = JSON.stringify(payload)
		for (const ws of this.ctx.getWebSockets(userId)) {
			try {
				ws.send(msg)
			} catch {
				// Socket already closed
			}
		}
	}
}

async function sendEmail(
	apiKey: string,
	to: string,
	subject: string,
	text: string,
): Promise<void> {
	const res = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${apiKey}`,
		},
		body: JSON.stringify({
			from: 'resend@brainchildeducation.com',
			to,
			subject,
			text,
		}),
	})
	if (!res.ok) throw new Error(`Resend error: ${res.status}`)
}

async function getUserIdFromRequest(
	request: Request,
	env: Env,
): Promise<string | null> {
	const auth = getWorkerAuth(env.DB)
	const session = await auth.api.getSession({ headers: request.headers })
	return session?.user?.id ?? null
}

export { IntakeFormDO } from './IntakeFormDO'
