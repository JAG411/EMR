import { DurableObject } from 'cloudflare:workers'
import type { Env } from './env'

interface StaleFormRow {
	parent_id: string
	parent_email: string
	parent_name: string
	creator_id: string | null
	creator_email: string | null
	creator_name: string | null
}
type AnySection = Record<string, any>

export class IntakeFormDO extends DurableObject<Env> {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env)
		ctx.blockConcurrencyWhile(async () => {
			ctx.storage.sql.exec(`
                CREATE TABLE IF NOT EXISTS intake_form (
                    id INTEGER PRIMARY KEY,
                    form_id TEXT,
                    draft_data TEXT
                )
            `)
		})
	}

	async fetch(reqeust: Request): Promise<Response> {
		const url = new URL(reqeust.url)

		if (url.pathname === '/intake-form/created') {
			const { formId } = await reqeust.json<{ formId: string }>()
			await this.ctx.storage.put('formId', formId)
			this.ctx.storage.sql.exec(
				'INSERT INTO intake_form (form_id) VALUES (?)',
				formId,
			)
			// await this.ctx.storage.setAlarm(Date.now() + 1000 * 60 * 60 * 24) // Set an alarm for 24 hours later
            await this.ctx.storage.setAlarm(Date.now() + 1000 * 60 * 5) // Set an alarm for 5 minutes later (testing)
			return new Response('OK')
		}

		if (url.pathname === '/intake-form/completed') {
			await this.ctx.storage.deleteAlarm() // Clear the alarm since the form is completed
			// this.ctx.storage.sql.exec('DELETE FROM intake_form') // Clear any stored form data
            await this.ctx.storage.deleteAll() // Clear all stored data (including formId)
			return new Response('OK')
		}

		if (url.pathname === '/intake-form/save') {
			await this.saveIntakeFormData(await reqeust.json())
			return new Response('OK')
		}

		if (url.pathname === '/intake-form/get') {
			return this.getIntakeFormData()
		}

		return new Response('Not found', { status: 404 })
	}

	private saveIntakeFormData(draftData: AnySection): void {
		const existing = this.ctx.storage.sql
			.exec('SELECT rowid FROM intake_form LIMIT 1')
			.toArray()

		if (existing.length > 0) {
			this.ctx.storage.sql.exec(
				`
                UPDATE intake_form
                SET draft_data = ?
            `,
				JSON.stringify(draftData),
			)
		} else {
			this.ctx.storage.sql.exec(
				`
                INSERT INTO intake_form (draft_data)
                VALUES (?)
            `,
				JSON.stringify(draftData),
			)
		}
	}

	private getIntakeFormData(): Response {
		const result = this.ctx.storage.sql
			.exec(`
            SELECT draft_data
            FROM intake_form
            LIMIT 1
        `)
			.toArray()

		if (result.length === 0) {
			return Response.json(null)
		}

		return Response.json({
			draftData: result[0].draft_data
				? (JSON.parse(result[0].draft_data as string) as AnySection)
				: null,
		})
	}

	async alarm(): Promise<void> {
		// When the alarm triggers, send a notification to the staff
		const formId = await this.ctx.storage.get<string>('formId')
		if (!formId) return

        console.log(`Alarm triggered for formId ${formId} — checking if it's stale...`)

		const result = await this.env.DB.prepare(`
            SELECT
                p.id   AS parent_id,
                p.email AS parent_email,
                p.name  AS parent_name,
                c.id    AS creator_id,
                c.email AS creator_email,
                c.name  AS creator_name
            FROM intake_forms f
            INNER JOIN user p ON f.assigned_to_user_id = p.id
            LEFT JOIN  user c ON f.created_by_user_id  = c.id
            WHERE f.id = ? AND f.status = 'incomplete'
        `)
			.bind(formId)
			.first<StaleFormRow>()

		if (!result) return // form completed or unassigned — alarm consumed, no reschedule

		const stub = this.env.NotificationService.get(
			this.env.NotificationService.idFromName('main'),
		)

		// In-app notification to the parent
		// await stub.fetch('https://internal/notify', {
		//     method: 'POST',
		//     headers: { 'Content-Type': 'application/json' },
		//     body: JSON.stringify({
		//         userId: result.parent_id,
		//         type: 'stale_form',
		//         title: 'Incomplete Intake Form',
		//         message: 'Your intake form has been waiting for over 24 hours. Please log in to complete it.',
		//         isRead: false,
		//     }),
		// })

		// In-app notification to staff (creator) if assigned
		if (result.creator_id) {
			await stub.fetch('https://internal/notify', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					userId: result.creator_id,
					type: 'stale_form',
					title: 'Incomplete Intake Form',
					message: `${result.parent_name}'s intake form has been waiting for over 24 hours.`,
					isRead: false,
				}),
			})
		}

		// Emails to parent + creating staff member
		// await Promise.allSettled([
		//     sendEmail(
		//         this.env.RESEND_API_KEY,
		//         result.parent_email,
		//         'Reminder: Incomplete Intake Form',
		//         `Dear ${result.parent_name},\n\nYour intake form has been incomplete for over 24 hours. Please log in to complete it.\n\nBest regards,\nThe GenCare Team`,
		//     ),
		//     result.creator_email
		//         ? sendEmail(
		//                 this.env.RESEND_API_KEY,
		//                 result.creator_email,
		//                 `Notification: Incomplete Intake Form for ${result.parent_name}`,
		//                 `Dear ${result.creator_name ?? 'there'},\n\nThe intake form assigned to ${result.parent_name} (${result.parent_email}) has been incomplete for over 24 hours.\n\nBest regards,\nThe GenCare Team`,
		//             )
		//         : null,
		// ])

		// Reschedule for another 24h so this repeats daily until completed
		// await this.ctx.storage.setAlarm(Date.now() + 1000 * 60 * 60 * 24)
        await this.ctx.storage.setAlarm(Date.now() + 1000 * 60 * 5) // Reschedule for another 5 minutes (testing)
	}
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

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
