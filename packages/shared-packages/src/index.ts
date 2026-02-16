// Shared packages entry point
export const sharedFunction = () => {
	return 'Hello from shared packages!'
}

export { createLogger } from './logging/logger'
export type { Logger } from './logging/logger'
export { getRequestId } from './logging/logger-utils'