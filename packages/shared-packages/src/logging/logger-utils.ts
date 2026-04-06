// import { crypto, type Request } from '@cloudflare/workers-types'

export function getRequestId(request: Request): string {
	return (
		request.headers.get('cf-ray') ??
		request.headers.get('x-request-id') ??
		crypto.randomUUID()
	)
}
