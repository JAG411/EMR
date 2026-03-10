import { createLogger, getRequestId } from '@start-concepts/shared-packages'
import { createMiddleware } from '@tanstack/react-start'

export const loggingMiddleware = createMiddleware().server(
	async ({ next, request }) => {
		const requestId = getRequestId(request)
		const url = new URL(request.url)
		const logger = createLogger({ worker: 'application', requestId })

		const start = Date.now()
		logger.info('request.start', { method: request.method, path: url.pathname })

		try {
			const result = await next({ context: { logger, requestId } })
			logger.info('request.end', {
				method: request.method,
				path: url.pathname,
				duration: Date.now() - start,
			})
			return result
		} catch (error) {
			logger.error(
				'request.error',
				{
					method: request.method,
					path: url.pathname,
					duration: Date.now() - start,
				},
				error,
			)
			throw error
		}
	},
)
