import type { User } from '../db/drizzle-out/schema'
import { hasPermission } from './rbac' 

export function readForm(user: Pick<User, 'role'> | null) {
    if (!user) return false
    return (
        hasPermission(user, 'read')
    )
}