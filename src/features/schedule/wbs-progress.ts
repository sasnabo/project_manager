import type { WbsNodeRow } from '#/features/schedule/types'

export type WbsRolledUpProgress = { done: number; total: number }

/**
 * 各ノードの直接チケット件数に、子ツリー分を加算した集計。
 * 重みは件数（将来工数ベースに差し替え可能）。
 */
export function rollupWbsTicketProgress(
  nodes: WbsNodeRow[],
  direct: Map<string, WbsRolledUpProgress>,
): Map<string, WbsRolledUpProgress> {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const children = new Map<string | null, string[]>()
  for (const n of nodes) {
    const parentKey =
      n.parentId != null && byId.has(n.parentId) ? n.parentId : null
    if (!children.has(parentKey)) children.set(parentKey, [])
    children.get(parentKey)!.push(n.id)
  }
  for (const arr of children.values()) {
    arr.sort((a, b) => byId.get(a)!.sortOrder - byId.get(b)!.sortOrder)
  }

  const memo = new Map<string, WbsRolledUpProgress>()

  function dfs(nodeId: string): WbsRolledUpProgress {
    const cached = memo.get(nodeId)
    if (cached) return cached
    const d = direct.get(nodeId) ?? { done: 0, total: 0 }
    let done = d.done
    let total = d.total
    for (const cid of children.get(nodeId) ?? []) {
      const c = dfs(cid)
      done += c.done
      total += c.total
    }
    const agg = { done, total }
    memo.set(nodeId, agg)
    return agg
  }

  for (const rid of children.get(null) ?? []) {
    dfs(rid)
  }
  for (const n of nodes) {
    if (!memo.has(n.id)) dfs(n.id)
  }

  return memo
}
