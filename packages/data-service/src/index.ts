// Data service entry point
export default {
	// biome-ignore lint/correctness/noUnusedFunctionParameters: cloudflare worker
	async fetch(request: Request): Promise<Response> {
		return new Response('Hello from data-service!', {
			headers: { 'content-type': 'text/plain' },
		})
	},
}
