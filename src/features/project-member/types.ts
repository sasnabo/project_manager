import type { InferSelectModel } from 'drizzle-orm'

import { projectMembers } from '#/db/schema'

export type ProjectMemberRole = InferSelectModel<typeof projectMembers>['role']

/** プロジェクト内メンバー1人分の集計（ダッシュボード用） */
export type ProjectMemberSummary = {
  userId: string
  userName: string
  role: ProjectMemberRole
  /** 担当チケットのうち未完了（done 以外） */
  openTicketCount: number
  /** 自分に割り当てられたチケット総数 */
  assignedTicketCount: number
  doneTicketCount: number
  /** 担当チケットにおける完了率 0–1。担当0件は null */
  completionRatio: number | null
  /** 当プロジェクトのチケットに紐づく work_logs の合計時間 */
  loggedHours: number
  /** 担当チケットの estimate_hours の合計（未設定は集計に含めない＝SQL の sum どおり） */
  assignedEstimateHoursTotal: number
}
