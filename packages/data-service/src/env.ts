export interface Env {
	DB: D1Database
	NotificationService: DurableObjectNamespace
	IntakeFormDO: DurableObjectNamespace
	RESEND_API_KEY: string
	INTERNAL_SECRET: string
}
