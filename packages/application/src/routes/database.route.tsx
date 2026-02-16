// biome-ignore lint/correctness/noUnusedImports: <TODO: Remove this once we have a real loader>
import { env } from 'cloudflare:workers'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

const getTodos = createServerFn().handler(async () => {
	const todos = 10
	return todos
})

export const Route = createFileRoute('/database')({
	component: DatabaseRoute,
	loader: async () => {
		const todos = await getTodos()
		return { todos }
	},
})

function DatabaseRoute() {
	return <div>Database</div>
}
