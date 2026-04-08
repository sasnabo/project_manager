import type { FlatWbsRow, WbsNodeRow } from '#/features/schedule/types'

/** 折りたたみなしのときに毎回同じ参照を使う（不必要な useMemo 再計算を避ける） */
export const NO_WBS_COLLAPSE = new Set<string>()

/**
 * WBS をフラット行にする。`collapsed` に含まれるノードの子孫は行に出さない。
 */
export function flattenWbs(
  nodes: WbsNodeRow[],
  collapsed: ReadonlySet<string> = NO_WBS_COLLAPSE,
): FlatWbsRow[] {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const byParent = new Map<string | null, WbsNodeRow[]>()
  for (const n of nodes) {
    const k =
      n.parentId != null && byId.has(n.parentId) ? n.parentId : null
    if (!byParent.has(k)) byParent.set(k, [])
    byParent.get(k)!.push(n)
  }
  for (const arr of byParent.values()) {
    arr.sort((a, b) => a.sortOrder - b.sortOrder)
  }

  const hiddenUnderCollapsed = new Set<string>()
  for (const cid of collapsed) {
    const stack = [...(byParent.get(cid) ?? [])]
    while (stack.length) {
      const n = stack.pop()!
      hiddenUnderCollapsed.add(n.id)
      stack.push(...(byParent.get(n.id) ?? []))
    }
  }

  const out: FlatWbsRow[] = []
  function walk(parentId: string | null, depth: number) {
    const kids = byParent.get(parentId) ?? []
    for (const n of kids) {
      out.push({ node: n, depth, rowIndex: out.length })
      if (!collapsed.has(n.id)) {
        walk(n.id, depth + 1)
      }
    }
  }
  walk(null, 0)
  const seen = new Set(out.map((r) => r.node.id))
  const orphans = nodes
    .filter(
      (n) => !seen.has(n.id) && !hiddenUnderCollapsed.has(n.id),
    )
    .sort((a, b) => a.sortOrder - b.sortOrder)
  for (const n of orphans) {
    out.push({ node: n, depth: 0, rowIndex: out.length })
  }
  return out
}

export function nodeIdsWithChildren(nodes: WbsNodeRow[]): Set<string> {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const parents = new Set<string>()
  for (const n of nodes) {
    const p =
      n.parentId != null && byId.has(n.parentId) ? n.parentId : null
    if (p != null) parents.add(p)
  }
  return parents
}

export function buildChildrenMap(nodes: WbsNodeRow[]): Map<string, WbsNodeRow[]> {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const byParent = new Map<string, WbsNodeRow[]>()
  for (const n of nodes) {
    const k =
      n.parentId != null && byId.has(n.parentId) ? n.parentId : null
    if (!byParent.has(k)) byParent.set(k, [])
    byParent.get(k)!.push(n)
  }
  for (const arr of byParent.values()) {
    arr.sort((a, b) => a.sortOrder - b.sortOrder)
  }
  return byParent
}

/** `rootId` の子孫（`rootId` 自身は含まない） */
export function collectDescendantIds(
  rootId: string,
  byParent: Map<string | null, WbsNodeRow[]>,
): Set<string> {
  const out = new Set<string>()
  const stack = [...(byParent.get(rootId) ?? [])]
  while (stack.length) {
    const n = stack.pop()!
    out.add(n.id)
    stack.push(...(byParent.get(n.id) ?? []))
  }
  return out
}
