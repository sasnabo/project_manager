import { createServerFn } from '@tanstack/react-start'
import { and, asc, eq, isNotNull, sql, sum } from 'drizzle-orm'

import { db } from '#/db'
import {
  projectMembers,
  tickets,
  users,
  workLogs,
} from '#/db/schema'

import type { ProjectMemberSummary } from './types'

function parseHours(value: string | null | undefined): number {
  if (value == null || value === '') return 0
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

export const getProjectMemberSummariesByProjectId = createServerFn({
  method: 'GET',
})
  .inputValidator((data: { projectId: string }) => data)
  .handler(async ({ data }): Promise<ProjectMemberSummary[]> => {
    const { projectId } = data

    const ticketStats = db
      .select({
        assigneeId: tickets.assigneeId,
        assignedTotal: sql<number>`cast(count(*) as int)`
          .mapWith(Number)
          .as('assignedTotal'),
        doneCount: sql<number>`cast(coalesce(sum(case when ${tickets.status} = 'done' then 1 else 0 end), 0) as int)`
          .mapWith(Number)
          .as('doneCount'),
        openCount: sql<number>`cast(coalesce(sum(case when ${tickets.status} = 'done' then 0 else 1 end), 0) as int)`
          .mapWith(Number)
          .as('openCount'),
      })
      .from(tickets)
      .where(
        and(eq(tickets.projectId, projectId), isNotNull(tickets.assigneeId)),
      )
      .groupBy(tickets.assigneeId)
      .as('ticket_stats')

    const estimateByAssignee = db
      .select({
        assigneeId: tickets.assigneeId,
        estimateTotal: sum(tickets.estimateHours).as('estimateTotal'),
      })
      .from(tickets)
      .where(
        and(eq(tickets.projectId, projectId), isNotNull(tickets.assigneeId)),
      )
      .groupBy(tickets.assigneeId)
      .as('estimate_by_assignee')

    const hoursByUser = db
      .select({
        userId: workLogs.userId,
        loggedHours: sum(workLogs.hours).as('loggedHours'),
      })
      .from(workLogs)
      .innerJoin(tickets, eq(workLogs.ticketId, tickets.id))
      .where(eq(tickets.projectId, projectId))
      .groupBy(workLogs.userId)
      .as('hours_by_user')

    const rows = await db
      .select({
        userId: projectMembers.userId,
        userName: users.name,
        role: projectMembers.role,
        assignedTotal: sql<number>`coalesce(${ticketStats.assignedTotal}, 0)`.mapWith(
          Number,
        ),
        doneCount: sql<number>`coalesce(${ticketStats.doneCount}, 0)`.mapWith(
          Number,
        ),
        openCount: sql<number>`coalesce(${ticketStats.openCount}, 0)`.mapWith(
          Number,
        ),
        loggedHoursRaw: hoursByUser.loggedHours,
        estimateTotalRaw: estimateByAssignee.estimateTotal,
      })
      .from(projectMembers)
      .innerJoin(users, eq(projectMembers.userId, users.id))
      .leftJoin(
        ticketStats,
        eq(ticketStats.assigneeId, projectMembers.userId),
      )
      .leftJoin(
        estimateByAssignee,
        eq(estimateByAssignee.assigneeId, projectMembers.userId),
      )
      .leftJoin(
        hoursByUser,
        eq(hoursByUser.userId, projectMembers.userId),
      )
      .where(eq(projectMembers.projectId, projectId))
      .orderBy(asc(users.name))

    return rows.map((r) => {
      const assigned = r.assignedTotal
      const done = r.doneCount
      const open = r.openCount
      const loggedHours = parseHours(
        r.loggedHoursRaw != null ? String(r.loggedHoursRaw) : '0',
      )
      const assignedEstimateHoursTotal = parseHours(
        r.estimateTotalRaw != null ? String(r.estimateTotalRaw) : '0',
      )
      return {
        userId: r.userId,
        userName: r.userName,
        role: r.role,
        openTicketCount: open,
        assignedTicketCount: assigned,
        doneTicketCount: done,
        completionRatio: assigned > 0 ? done / assigned : null,
        loggedHours,
        assignedEstimateHoursTotal,
      }
    })
  })
