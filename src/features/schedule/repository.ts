import { createServerFn } from '@tanstack/react-start'
import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm'

import { db } from '#/db'
import { tickets, wbsNodes } from '#/db/schema'

export const getWbsNodesByProjectId = createServerFn({ method: 'GET' })
  .inputValidator((data: { projectId: string }) => data)
  .handler(async ({ data }) => {
    return db
      .select()
      .from(wbsNodes)
      .where(eq(wbsNodes.projectId, data.projectId))
      .orderBy(asc(wbsNodes.sortOrder))
  })

/** WBS に紐づくチケットの件数（done / 総数）をノード単位で返す。未割当チケットは含めない。 */
export const getTicketCountsByWbsNodeForProject = createServerFn({
  method: 'GET',
})
  .inputValidator((data: { projectId: string }) => data)
  .handler(async ({ data }) => {
    const doneSum = sql<number>`cast(coalesce(sum(case when ${tickets.status} = 'done' then 1 else 0 end), 0) as int)`
    const rows = await db
      .select({
        wbsNodeId: tickets.wbsNodeId,
        done: doneSum.mapWith(Number).as('done'),
        total: sql<number>`cast(count(*) as int)`.mapWith(Number).as('total'),
      })
      .from(tickets)
      .where(
        and(
          eq(tickets.projectId, data.projectId),
          isNotNull(tickets.wbsNodeId),
        ),
      )
      .groupBy(tickets.wbsNodeId)

    return rows.map((r) => ({
      wbsNodeId: r.wbsNodeId!,
      done: r.done,
      total: r.total,
    }))
  })

function normDate(v: string | null | undefined): string | null {
  if (v == null || v === '') return null
  return v
}

async function assertParentInProject(
  projectId: string,
  parentId: string | null,
): Promise<void> {
  if (parentId == null) return
  const [p] = await db
    .select()
    .from(wbsNodes)
    .where(and(eq(wbsNodes.id, parentId), eq(wbsNodes.projectId, projectId)))
    .limit(1)
  if (!p) {
    throw new Error('親ノードが見つからないか、別プロジェクトです')
  }
}

async function assertNoParentCycle(
  projectId: string,
  nodeId: string,
  newParentId: string | null,
): Promise<void> {
  if (newParentId == null) return
  const all = await db
    .select()
    .from(wbsNodes)
    .where(eq(wbsNodes.projectId, projectId))
  const byId = new Map(all.map((n) => [n.id, n]))
  let cur: string | null = newParentId
  for (let i = 0; i < all.length + 2 && cur != null; i++) {
    if (cur === nodeId) {
      throw new Error('親に自分自身や子孫は指定できません')
    }
    const n = byId.get(cur)
    if (!n) break
    const raw = n.parentId
    cur = raw != null && byId.has(raw) ? raw : null
  }
}

export const createWbsNode = createServerFn({ method: 'POST' })
  .inputValidator(
    (data: {
      projectId: string
      name: string
      parentId: string | null
      startDate?: string | null
      endDate?: string | null
    }) => data,
  )
  .handler(async ({ data }) => {
    const name = data.name.trim()
    if (name === '') throw new Error('名前を入力してください')

    await assertParentInProject(data.projectId, data.parentId)

    const siblingCond =
      data.parentId == null
        ? isNull(wbsNodes.parentId)
        : eq(wbsNodes.parentId, data.parentId)

    const [agg] = await db
      .select({
        m: sql<number>`coalesce(max(${wbsNodes.sortOrder}), -1)`
          .mapWith(Number)
          .as('m'),
      })
      .from(wbsNodes)
      .where(and(eq(wbsNodes.projectId, data.projectId), siblingCond))

    const sortOrder = (agg?.m ?? -1) + 1

    const [row] = await db
      .insert(wbsNodes)
      .values({
        projectId: data.projectId,
        parentId: data.parentId,
        name,
        startDate: normDate(data.startDate),
        endDate: normDate(data.endDate),
        sortOrder,
      })
      .returning()

    return row
  })

export const updateWbsNode = createServerFn({ method: 'POST' })
  .inputValidator(
    (data: {
      projectId: string
      id: string
      name: string
      parentId: string | null
      startDate?: string | null
      endDate?: string | null
      sortOrder: number
    }) => data,
  )
  .handler(async ({ data }) => {
    const name = data.name.trim()
    if (name === '') throw new Error('名前を入力してください')

    const [existing] = await db
      .select()
      .from(wbsNodes)
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )
      .limit(1)
    if (!existing) throw new Error('ノードが見つかりません')

    if (data.parentId === data.id) {
      throw new Error('親に自分自身は指定できません')
    }

    await assertParentInProject(data.projectId, data.parentId)
    await assertNoParentCycle(data.projectId, data.id, data.parentId)

    const [row] = await db
      .update(wbsNodes)
      .set({
        name,
        parentId: data.parentId,
        startDate: normDate(data.startDate),
        endDate: normDate(data.endDate),
        sortOrder: data.sortOrder,
      })
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )
      .returning()

    return row
  })

/** 名前のみ更新（ガント軽量編集用） */
export const updateWbsNodeName = createServerFn({ method: 'POST' })
  .inputValidator(
    (data: { projectId: string; id: string; name: string }) => data,
  )
  .handler(async ({ data }) => {
    const name = data.name.trim()
    if (name === '') throw new Error('名前を入力してください')

    const [existing] = await db
      .select()
      .from(wbsNodes)
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )
      .limit(1)
    if (!existing) throw new Error('ノードが見つかりません')

    const [row] = await db
      .update(wbsNodes)
      .set({ name })
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )
      .returning()

    return row
  })

/** 開始・終了日のみ更新（ガント編集モード用。名前・親・並びは変更しない） */
export const updateWbsNodeDates = createServerFn({ method: 'POST' })
  .inputValidator(
    (data: {
      projectId: string
      id: string
      startDate?: string | null
      endDate?: string | null
    }) => data,
  )
  .handler(async ({ data }) => {
    const [existing] = await db
      .select()
      .from(wbsNodes)
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )
      .limit(1)
    if (!existing) throw new Error('ノードが見つかりません')

    const start = normDate(data.startDate)
    const end = normDate(data.endDate)
    if (start != null && end != null && end < start) {
      throw new Error('終了日は開始日以降にしてください')
    }

    const [row] = await db
      .update(wbsNodes)
      .set({
        startDate: start,
        endDate: end,
      })
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )
      .returning()

    return row
  })

/** 子が 1 件でもいる場合は削除しない（ガント編集モード用） */
export const deleteWbsLeafNode = createServerFn({ method: 'POST' })
  .inputValidator((data: { projectId: string; id: string }) => data)
  .handler(async ({ data }) => {
    const [existing] = await db
      .select()
      .from(wbsNodes)
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )
      .limit(1)
    if (!existing) throw new Error('ノードが見つかりません')

    const [child] = await db
      .select({ id: wbsNodes.id })
      .from(wbsNodes)
      .where(
        and(
          eq(wbsNodes.projectId, data.projectId),
          eq(wbsNodes.parentId, data.id),
        ),
      )
      .limit(1)

    if (child) {
      throw new Error('子ノードがあるため削除できません。WBS 編集画面で整理してください。')
    }

    await db
      .delete(wbsNodes)
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )

    return { ok: true as const }
  })

export const deleteWbsNode = createServerFn({ method: 'POST' })
  .inputValidator((data: { projectId: string; id: string }) => data)
  .handler(async ({ data }) => {
    const [existing] = await db
      .select()
      .from(wbsNodes)
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )
      .limit(1)
    if (!existing) throw new Error('ノードが見つかりません')

    await db
      .update(wbsNodes)
      .set({ parentId: existing.parentId })
      .where(
        and(
          eq(wbsNodes.projectId, data.projectId),
          eq(wbsNodes.parentId, data.id),
        ),
      )

    await db
      .delete(wbsNodes)
      .where(
        and(eq(wbsNodes.id, data.id), eq(wbsNodes.projectId, data.projectId)),
      )

    return { ok: true as const }
  })
