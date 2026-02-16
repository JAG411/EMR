// biome-ignore lint/correctness/noUnusedImports: <TODO: Remove this once we have a real relations>
import { relations } from 'drizzle-orm/relations'
// biome-ignore lint/correctness/noUnusedImports: <TODO: Remove this once we have a model>
import { user, session, account } from './schema'

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}))

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}))