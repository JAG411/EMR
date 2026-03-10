import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { authMiddleware } from '../middleware/auth'
import { getSession } from '../auth'
import { createServerFn } from '@tanstack/react-start'
import { redirect } from '@tanstack/react-router'
import { readForm } from '@start-concepts/shared-packages/permissions/forms'

const Server = createServerFn()
  .middleware([authMiddleware])
  .handler(async () => {
    return {authenticated: true}
  })

export const Route = createFileRoute('/form')({
  component: RouteComponent,
  beforeLoad: async () => {
    await Server()
  }
})

function RouteComponent() {
    const navigate = useNavigate()
    const session = getSession()
    console.log('Session in RouteComponent:', session)
    const user = session?.user
    console.log('Current user:', user)
    if (!user) {
      redirect({ to: '/login' })
    }
    if (!readForm(user)) {
        console.log('User does not have permission to read form')
        navigate({ to: '/dashboard' })
    }
  return <div>Read Form</div>
}
