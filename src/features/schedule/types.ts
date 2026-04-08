import type { InferSelectModel } from 'drizzle-orm'

import type { wbsNodes } from '#/db/schema'

export type WbsNodeRow = InferSelectModel<typeof wbsNodes>

export type FlatWbsRow = {
  node: WbsNodeRow
  depth: number
  rowIndex: number
}

/** ノードに直接ぶら下がるチケットの集計（サーバー返却用） */
export type WbsTicketDirectCount = {
  wbsNodeId: string
  done: number
  total: number
}
