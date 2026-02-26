import { createFileRoute } from '@tanstack/react-router'
import { authMiddleware } from '../middleware/auth'
import { createServerFn } from '@tanstack/react-start'

const Server = createServerFn()
  .middleware([authMiddleware])
  .handler(async () => {
    return {authenticated: true}
  })

export const Route = createFileRoute('/dashboard')({
  component: RouteComponent,
  beforeLoad: async () => {
    await Server()
  }
})

function RouteComponent() {
  return <div>Dashboard</div>
}
