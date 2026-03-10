type LogLevel = 'debug' | 'info' | 'warn' | 'error'
type WorkerName = 'application' | 'data-service'

interface LogEntry {
	timestamp: string
	level: LogLevel
	worker: WorkerName
	requestId: string
	message: string
	data?: Record<string, unknown>
	error?: { name: string; message: string; stack?: string }
}

interface LoggerOptions {
	worker: WorkerName
	requestId: string
	minLevel?: LogLevel
}

const LEVEL_ORDER: Record<LogLevel, number> = {
	debug: 0,
	info: 1,
	warn: 2,
	error: 3,
}

const CONSOLE_METHOD: Record<LogLevel, 'log' | 'warn' | 'error'> = {
	debug: 'log',
	info: 'log',
	warn: 'warn',
	error: 'error',
}

export function createLogger(options: LoggerOptions) {
	const { worker, requestId, minLevel = 'debug' } = options

	function emit(
		level: LogLevel,
		message: string,
		data?: Record<string, unknown>,
		error?: unknown,
	) {
		if (LEVEL_ORDER[level] < LEVEL_ORDER[minLevel]) return

		const entry: LogEntry = {
			timestamp: new Date().toISOString(),
			level,
			worker,
			requestId,
			message,
		}
		if (data) entry.data = data
		if (error instanceof Error) {
			entry.error = {
				name: error.name,
				message: error.message,
				stack: error.stack,
			}
		}

		console[CONSOLE_METHOD[level]](JSON.stringify(entry))
	}

	return {
		debug: (msg: string, data?: Record<string, unknown>) =>
			emit('debug', msg, data),
		info: (msg: string, data?: Record<string, unknown>) =>
			emit('info', msg, data),
		warn: (msg: string, data?: Record<string, unknown>) =>
			emit('warn', msg, data),
		error: (msg: string, data?: Record<string, unknown>, err?: unknown) =>
			emit('error', msg, data, err),
	}
}

export type Logger = ReturnType<typeof createLogger>
