import type { InferSelectModel } from 'drizzle-orm'

import type { tickets } from '#/db/schema'

/** `getTicketsWithConsumedHoursByProjectId` の1行相当 */
export type TicketWithConsumedHours = InferSelectModel<typeof tickets> & {
  consumedHours: string | null
  assigneeName: string | null
}
