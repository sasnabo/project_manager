import { createServerFn } from '@tanstack/react-start'
import { db } from '@/db'
import { tickets, users, workLogs } from '@/db/schema'
import { eq, getTableColumns, sum } from 'drizzle-orm'

export const getAllTicketsByProjectId = createServerFn({ method: 'GET' })
  .inputValidator((data: { projectId: string }) => data)
  .handler(async ({ data }) => {
    return db.select().from(tickets).where(eq(tickets.projectId, data.projectId))
  })

/** チケット行 + 紐づく work_logs の hours 合計（ログなしは null → 呼び出し側で 0 扱い可） */
export const getTicketsWithConsumedHoursByProjectId = createServerFn({
  method: 'GET',
})
  .inputValidator((data: { projectId: string }) => data)
  .handler(async ({ data }) => {
    const hoursByTicket = db
      .select({
        ticketId: workLogs.ticketId,
        consumedHours: sum(workLogs.hours).as('consumedHours'),
      })
      .from(workLogs)
      .groupBy(workLogs.ticketId)
      .as('hours_by_ticket')

    return db
      .select({
        ...getTableColumns(tickets),
        consumedHours: hoursByTicket.consumedHours,
        assigneeName: users.name,
      })
      .from(tickets)
      .leftJoin(hoursByTicket, eq(hoursByTicket.ticketId, tickets.id))
      .leftJoin(users, eq(tickets.assigneeId, users.id))
      .where(eq(tickets.projectId, data.projectId))
  })
