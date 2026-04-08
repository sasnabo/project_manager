import { useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Minus, Plus } from 'lucide-react'

import { rollupWbsTicketProgress } from '#/features/schedule/wbs-progress'
import {
  createWbsNode,
  deleteWbsLeafNode,
  updateWbsNodeDates,
  updateWbsNodeName,
} from '#/features/schedule/repository'
import type { WbsNodeRow, WbsTicketDirectCount } from '#/features/schedule/types'
import { flattenWbs, nodeIdsWithChildren } from '#/features/schedule/wbs-tree'
import { cn } from '#/shared/utils'

const LABEL_W = 272
const ROW_H = 36
const HEADER_H = 40
const DAY_W = 20

function parseYmd(s: string | null | undefined): Date | null {
  if (s == null || s === '') return null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function diffDays(a: Date, b: Date): number {
  const ms = startOfDay(a).getTime() - startOfDay(b).getTime()
  return Math.round(ms / 86400000)
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

function formatDayLabel(d: Date): string {
  return new Intl.DateTimeFormat('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).format(d)
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function effectiveRange(
  node: WbsNodeRow,
  rangeStart: Date,
  rangeEnd: Date,
): { start: Date; end: Date } {
  let start = parseYmd(node.startDate)
  let end = parseYmd(node.endDate)
  if (!start && !end) {
    start = startOfDay(rangeStart)
    end = addDays(start, 1)
  } else if (start && !end) {
    end = addDays(start, 1)
  } else if (!start && end) {
    start = addDays(end, -1)
  }
  if (!start || !end) {
    start = startOfDay(rangeStart)
    end = addDays(start, 1)
  }
  if (end < start) end = start
  return { start, end }
}

/** 今日列上の縦区間に短いジグザグ（イナズマ風） */
function lightningVerticalPath(
  x0: number,
  yTop: number,
  yBottom: number,
  amplitude = 3,
  step = 5,
): string {
  if (yBottom <= yTop) return ''
  let x = x0
  let dir = 1
  const parts: string[] = []
  for (let y = yTop; y < yBottom; y += step) {
    const ny = Math.min(y + step, yBottom)
    x = x0 + dir * amplitude
    parts.push(`L ${x} ${ny}`)
    dir *= -1
  }
  return parts.join(' ')
}

function dependencyStepPath(
  xFrom: number,
  yFrom: number,
  xTo: number,
  yTo: number,
): string {
  const midX = xFrom + Math.max(12, (xTo - xFrom) * 0.5)
  return `M ${xFrom} ${yFrom} L ${midX} ${yFrom} L ${midX} ${yTo} L ${xTo} ${yTo}`
}

function ProgressLabel({ p }: { p: { done: number; total: number } }) {
  if (p.total <= 0) {
    return <span className="shrink-0 font-normal text-muted-foreground"> · —</span>
  }
  const pct = Math.round((100 * p.done) / p.total)
  return (
    <span className="shrink-0 font-normal text-muted-foreground"> · {pct}%</span>
  )
}

function GanttBar({
  left,
  width,
  progress,
  dateTitle,
  progressEnabled,
  editMode,
}: {
  left: number
  width: number
  progress: { done: number; total: number }
  dateTitle: string
  progressEnabled: boolean
  editMode?: boolean
}) {
  if (!progressEnabled) {
    return (
      <div
        className={cn(
          'absolute top-1/2 h-5 -translate-y-1/2 rounded-sm bg-primary/80',
          editMode && 'pointer-events-none',
        )}
        style={{ left, width }}
        title={dateTitle}
      />
    )
  }

  const ratio =
    progress.total > 0 ? Math.min(1, progress.done / progress.total) : 0
  const pct =
    progress.total > 0 ? Math.round((100 * progress.done) / progress.total) : null
  const progressTitle =
    progress.total > 0
      ? `${dateTitle} · 完了 ${progress.done}/${progress.total}${pct != null ? ` (${pct}%)` : ''}`
      : `${dateTitle} · 配下にチケットなし`

  return (
    <div
      className={cn(
        'absolute top-1/2 h-5 -translate-y-1/2 overflow-hidden rounded-sm bg-primary/25',
        editMode && 'pointer-events-none',
      )}
      style={{ left, width }}
      title={progressTitle}
    >
      {ratio > 0 ? (
        <div
          className="h-full bg-emerald-600/90"
          style={{ width: `${ratio * 100}%` }}
        />
      ) : null}
    </div>
  )
}

type WbsGanttViewProps = {
  nodes: WbsNodeRow[]
  /** 省略時は進捗バーなし（従来どおり） */
  ticketCountsByWbsNode?: WbsTicketDirectCount[]
  /** `?edit=1` と連動。追加・日付・葉削除 */
  editMode?: boolean
  projectId?: string
  className?: string
}

function EditableNodeName({
  node,
  projectId,
  onError,
  onInvalidate,
}: {
  node: WbsNodeRow
  projectId: string
  onError: (m: string | null) => void
  onInvalidate: () => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(node.name)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setDraft(node.name)
  }, [node.id, node.name])

  const save = useCallback(async () => {
    const n = draft.trim()
    if (n === '') {
      onError('名前を入力してください')
      setDraft(node.name)
      setEditing(false)
      return
    }
    if (n === node.name) {
      setEditing(false)
      return
    }
    onError(null)
    setBusy(true)
    try {
      await updateWbsNodeName({
        data: { projectId, id: node.id, name: n },
      })
      setEditing(false)
      await onInvalidate()
    } catch (e) {
      onError(e instanceof Error ? e.message : '名前の保存に失敗しました')
      setDraft(node.name)
    } finally {
      setBusy(false)
    }
  }, [draft, node.id, node.name, onError, onInvalidate, projectId])

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        disabled={busy}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void save()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void save()
          if (e.key === 'Escape') {
            setDraft(node.name)
            setEditing(false)
          }
        }}
        className="min-w-0 max-w-[9rem] flex-1 rounded border border-primary bg-background px-1 py-0.5 text-sm font-medium"
      />
    )
  }

  return (
    <span
      role="button"
      tabIndex={0}
      title="ダブルクリックで名前を編集"
      className="min-w-0 cursor-text truncate font-medium text-foreground underline-offset-2 hover:underline"
      onDoubleClick={() => setEditing(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setEditing(true)
        }
      }}
    >
      {node.name}
    </span>
  )
}

function PlusAddChild({
  projectId,
  parentId,
  onError,
  onInvalidate,
}: {
  projectId: string
  parentId: string
  onError: (m: string | null) => void
  onInvalidate: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const n = name.trim()
    if (n === '') {
      onError('名前を入力してください')
      return
    }
    onError(null)
    setBusy(true)
    try {
      await createWbsNode({
        data: { projectId, name: n, parentId },
      })
      setName('')
      setOpen(false)
      await onInvalidate()
    } catch (e) {
      onError(e instanceof Error ? e.message : '追加に失敗しました')
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        title="子ノードを追加"
        onClick={() => setOpen(true)}
        className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
      >
        <Plus className="size-3.5" strokeWidth={2} />
      </button>
    )
  }

  return (
    <span className="flex max-w-[11rem] items-center gap-0.5">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        disabled={busy}
        placeholder="名前"
        className="min-w-0 flex-1 rounded border border-input bg-background px-1 py-0.5 text-xs"
        onKeyDown={(e) => {
          if (e.key === 'Enter') void submit()
          if (e.key === 'Escape') {
            setName('')
            setOpen(false)
          }
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => void submit()}
        className="rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground"
      >
        OK
      </button>
    </span>
  )
}

function CompactAddRoot({
  projectId,
  onError,
  onInvalidate,
}: {
  projectId: string
  onError: (m: string | null) => void
  onInvalidate: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const n = name.trim()
    if (n === '') {
      onError('名前を入力してください')
      return
    }
    onError(null)
    setBusy(true)
    try {
      await createWbsNode({
        data: { projectId, name: n, parentId: null },
      })
      setName('')
      setOpen(false)
      await onInvalidate()
    } catch (e) {
      onError(e instanceof Error ? e.message : '追加に失敗しました')
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        title="ルートにノードを追加"
        onClick={() => setOpen(true)}
        className="ml-1 flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      >
        <Plus className="size-3.5" strokeWidth={2} />
      </button>
    )
  }

  return (
    <span className="ml-1 flex items-center gap-1">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        disabled={busy}
        placeholder="ルート名"
        className="w-28 rounded border border-input bg-background px-1 py-0.5 text-xs"
        onKeyDown={(e) => {
          if (e.key === 'Enter') void submit()
          if (e.key === 'Escape') {
            setName('')
            setOpen(false)
          }
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => void submit()}
        className="text-[10px] text-primary hover:underline"
      >
        OK
      </button>
    </span>
  )
}

function LeafDeleteButton({
  projectId,
  node,
  onError,
  onInvalidate,
}: {
  projectId: string
  node: WbsNodeRow
  onError: (m: string | null) => void
  onInvalidate: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)

  const remove = async () => {
    if (
      !window.confirm(
        `「${node.name}」を削除しますか？（子がいる場合は削除できません）`,
      )
    ) {
      return
    }
    onError(null)
    setBusy(true)
    try {
      await deleteWbsLeafNode({ data: { projectId, id: node.id } })
      await onInvalidate()
    } catch (e) {
      onError(e instanceof Error ? e.message : '削除に失敗しました')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      title="削除（子ノードがないときのみ）"
      disabled={busy}
      onClick={() => void remove()}
      className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/15 hover:text-destructive disabled:opacity-50"
    >
      <Minus className="size-3.5" strokeWidth={2} />
    </button>
  )
}

export function WbsGanttView({
  nodes,
  ticketCountsByWbsNode,
  editMode = false,
  projectId,
  className,
}: WbsGanttViewProps) {
  const router = useRouter()
  const [scheduleError, setScheduleError] = useState<string | null>(null)
  const [showLightningToday, setShowLightningToday] = useState(true)
  const [collapsedWbsIds, setCollapsedWbsIds] = useState(() => new Set<string>())
  const flat = useMemo(
    () => flattenWbs(nodes, collapsedWbsIds),
    [nodes, collapsedWbsIds],
  )

  const idsWithChildren = useMemo(() => nodeIdsWithChildren(nodes), [nodes])

  const toggleWbsCollapsed = (id: string) => {
    setCollapsedWbsIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const invalidateSchedule = async () => {
    await router.invalidate()
  }

  /** ガント上で日付範囲をドラッグ選択 */
  const dragRangeRef = useRef<{ nodeId: string; a: number; b: number } | null>(
    null,
  )
  const [dragRangeRev, setDragRangeRev] = useState(0)
  const ganttScrollRef = useRef<HTMLDivElement>(null)

  const progressByNodeId = useMemo(() => {
    if (ticketCountsByWbsNode === undefined) return null
    const direct = new Map(
      ticketCountsByWbsNode.map((c) => [
        c.wbsNodeId,
        { done: c.done, total: c.total },
      ]),
    )
    return rollupWbsTicketProgress(nodes, direct)
  }, [nodes, ticketCountsByWbsNode])
  const idToRow = useMemo(() => {
    const m = new Map<string, number>()
    flat.forEach((r, i) => m.set(r.node.id, i))
    return m
  }, [flat])

  const { rangeStart, rangeEnd, numDays, days } = useMemo(() => {
    const today = startOfDay(new Date())
    let rs = addDays(today, -7)
    let re = addDays(today, 56)
    for (const n of nodes) {
      const a = parseYmd(n.startDate)
      const b = parseYmd(n.endDate)
      if (a && a < rs) rs = startOfDay(a)
      if (b && b > re) re = startOfDay(b)
      if (a && a > re) re = startOfDay(a)
      if (b && b < rs) rs = startOfDay(b)
    }
    const nd = Math.max(14, diffDays(re, rs) + 1)
    const dlist: Date[] = []
    for (let i = 0; i < nd; i++) dlist.push(addDays(rs, i))
    return { rangeStart: rs, rangeEnd: addDays(rs, nd - 1), numDays: nd, days: dlist }
  }, [nodes])

  useEffect(() => {
    if (!editMode || !projectId) return

    const EDGE_PX = 56
    const SCROLL_STEP = 16
    const timelineWidth = numDays * DAY_W

    const applyPointerToDrag = (e: MouseEvent) => {
      const d = dragRangeRef.current
      const el = ganttScrollRef.current
      if (!d || !el) return

      const r = el.getBoundingClientRect()
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)

      if (e.clientX < r.left + EDGE_PX) {
        for (let k = 0; k < 4 && el.scrollLeft > 0; k++) {
          el.scrollLeft = Math.max(0, el.scrollLeft - SCROLL_STEP)
        }
      } else if (e.clientX > r.right - EDGE_PX) {
        for (let k = 0; k < 4 && el.scrollLeft < maxScroll; k++) {
          el.scrollLeft = Math.min(maxScroll, el.scrollLeft + SCROLL_STEP)
        }
      }

      const xInContent = e.clientX - r.left + el.scrollLeft
      if (xInContent < LABEL_W) {
        return
      }
      const timelineEnd = LABEL_W + timelineWidth
      const clampedX = Math.min(xInContent, timelineEnd - 0.001)
      const idx = Math.min(
        numDays - 1,
        Math.max(0, Math.floor((clampedX - LABEL_W) / DAY_W)),
      )
      if (d.b !== idx) {
        d.b = idx
        setDragRangeRev((x) => x + 1)
      }
    }

    const onMove = (e: MouseEvent) => {
      if (!dragRangeRef.current) return
      applyPointerToDrag(e)
    }

    const onUp = async () => {
      const d = dragRangeRef.current
      if (!d) return
      const i0 = Math.min(d.a, d.b)
      const i1 = Math.max(d.a, d.b)
      dragRangeRef.current = null
      setDragRangeRev((x) => x + 1)
      setScheduleError(null)
      try {
        await updateWbsNodeDates({
          data: {
            projectId,
            id: d.nodeId,
            startDate: toIsoDate(days[i0]),
            endDate: toIsoDate(days[i1]),
          },
        })
        await router.invalidate()
      } catch (e) {
        setScheduleError(
          e instanceof Error ? e.message : '期間の更新に失敗しました',
        )
      }
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [editMode, projectId, days, router, numDays])

  const isDayInDragRange = (nodeId: string, i: number) => {
    void dragRangeRev
    const d = dragRangeRef.current
    if (!d || d.nodeId !== nodeId) return false
    const lo = Math.min(d.a, d.b)
    const hi = Math.max(d.a, d.b)
    return i >= lo && i <= hi
  }

  const onRangeMouseDown = (nodeId: string, dayIndex: number) => {
    if (!editMode || !projectId) return
    dragRangeRef.current = { nodeId, a: dayIndex, b: dayIndex }
    setDragRangeRev((x) => x + 1)
  }

  const onRangeMouseEnter = (nodeId: string, dayIndex: number) => {
    const d = dragRangeRef.current
    if (d && d.nodeId === nodeId) {
      d.b = dayIndex
      setDragRangeRev((x) => x + 1)
    }
  }

  const today = startOfDay(new Date())
  const todayOffset = diffDays(today, rangeStart)
  const todayInRange = todayOffset >= 0 && todayOffset < numDays

  const bars = useMemo(() => {
    return flat.map((r) => {
      const { start, end } = effectiveRange(r.node, rangeStart, rangeEnd)
      const s = diffDays(start, rangeStart)
      const e = diffDays(end, rangeStart)
      const left = LABEL_W + s * DAY_W
      const width = Math.max(DAY_W, (e - s + 1) * DAY_W)
      return { ...r, left, width, start, end }
    })
  }, [flat, rangeStart, rangeEnd])

  const dependencyPaths = useMemo(() => {
    const paths: string[] = []
    for (const row of bars) {
      const pid = row.node.parentId
      if (!pid) continue
      const pIdx = idToRow.get(pid)
      if (pIdx == null) continue
      const parent = bars[pIdx]
      const yP = HEADER_H + pIdx * ROW_H + ROW_H / 2
      const yC = HEADER_H + row.rowIndex * ROW_H + ROW_H / 2
      const xFrom = parent.left + parent.width
      const xTo = row.left
      if (xTo <= xFrom + 2) continue
      paths.push(dependencyStepPath(xFrom, yP, xTo, yC))
    }
    return paths
  }, [bars, idToRow])

  const totalW = LABEL_W + numDays * DAY_W
  const totalH = HEADER_H + flat.length * ROW_H
  const todayX = LABEL_W + todayOffset * DAY_W + DAY_W / 2

  /** 今日列のヘッダー直下ガイド（細い直線）＋各行は完了率ぶんだけ下から今日列上のイナズマ */
  const todayLightningLayers = useMemo(() => {
    if (!todayInRange || !showLightningToday) {
      return {
        headerGuideD: '',
        rowMarks: [] as { id: string; kind: 'line' | 'zigzag'; d: string }[],
      }
    }
    const headerGuideD = `M ${todayX} 1 L ${todayX} ${HEADER_H - 1}`
    const rowMarks: { id: string; kind: 'line' | 'zigzag'; d: string }[] = []
    for (const row of bars) {
      const p = progressByNodeId?.get(row.node.id) ?? { done: 0, total: 0 }
      const yRowTop = HEADER_H + row.rowIndex * ROW_H
      const yRowBottom = yRowTop + ROW_H - 1
      const yLineTop = yRowTop + 1
      const yLineBottom = yRowBottom - 1

      const hasTicketRollup = p.total > 0
      const hasDone = p.done > 0

      if (!hasTicketRollup || !hasDone) {
        rowMarks.push({
          id: row.node.id,
          kind: 'line',
          d: `M ${todayX} ${yLineTop} L ${todayX} ${yLineBottom}`,
        })
        continue
      }

      const ratio = Math.min(1, p.done / p.total)
      const innerH = yRowBottom - yRowTop
      const segH = Math.max(3, innerH * ratio)
      const ySegTop = yRowBottom - segH
      rowMarks.push({
        id: row.node.id,
        kind: 'zigzag',
        d: `M ${todayX} ${ySegTop} ${lightningVerticalPath(todayX, ySegTop, yRowBottom)}`,
      })
    }
    return { headerGuideD, rowMarks }
  }, [todayInRange, showLightningToday, todayX, bars, progressByNodeId])

  if (nodes.length === 0 && (!editMode || !projectId)) {
    return (
      <div
        className={cn(
          'rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground',
          className,
        )}
      >
        WBS ノードがまだありません。上部の「編集」から追加するか、WBS 編集画面で登録してください。
      </div>
    )
  }

  if (nodes.length === 0 && editMode && projectId) {
    return (
      <div className={cn('rounded-xl border border-border bg-card', className)}>
        <div className="flex flex-wrap items-center justify-end gap-2 border-b border-border bg-muted/20 px-3 py-2">
          <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              className="size-3.5 rounded border-input accent-amber-500"
              checked={showLightningToday}
              onChange={(e) => setShowLightningToday(e.target.checked)}
            />
            今日列・進捗イナズマを表示
          </label>
        </div>
        <div className="space-y-3 p-6">
          {scheduleError ? (
            <p
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {scheduleError}
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            まだ WBS ノードがありません。ルートノードを追加するとガントが表示されます。
          </p>
          <CompactAddRoot
            projectId={projectId}
            onError={setScheduleError}
            onInvalidate={invalidateSchedule}
          />
        </div>
      </div>
    )
  }

  const canEditSchedule = Boolean(editMode && projectId)

  return (
    <div className={cn('rounded-xl border border-border bg-card', className)}>
      <div className="flex flex-wrap items-center justify-end gap-2 border-b border-border bg-muted/20 px-3 py-2">
        <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            className="size-3.5 rounded border-input accent-amber-500"
            checked={showLightningToday}
            onChange={(e) => setShowLightningToday(e.target.checked)}
          />
          今日列・進捗イナズマを表示
        </label>
      </div>
      {scheduleError ? (
        <p
          className="border-b border-border bg-destructive/5 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {scheduleError}
        </p>
      ) : null}
      <div ref={ganttScrollRef} className="overflow-x-auto">
        <div className="relative" style={{ width: totalW, minHeight: totalH }}>
          {/* ヘッダー行（日付スケール） */}
          <div
            className="flex border-b border-border bg-muted/40"
            style={{ height: HEADER_H }}
          >
            <div
              className="flex shrink-0 items-center gap-1 border-r border-border pb-1 pl-2 text-xs font-medium text-muted-foreground"
              style={{ width: LABEL_W }}
            >
              <span className="pl-1">WBS</span>
              {canEditSchedule ? (
                <CompactAddRoot
                  projectId={projectId!}
                  onError={setScheduleError}
                  onInvalidate={invalidateSchedule}
                />
              ) : null}
            </div>
            <div className="flex">
              {days.map((d, i) => (
                <div
                  key={i}
                  className={cn(
                    'flex flex-col items-center justify-end border-r border-border/60 pb-1 text-[10px] leading-tight text-muted-foreground',
                    startOfDay(d).getDay() === 0 || startOfDay(d).getDay() === 6
                      ? 'bg-muted/50'
                      : '',
                  )}
                  style={{ width: DAY_W }}
                >
                  {i === 0 || d.getDate() === 1 ? (
                    <span className="font-medium text-foreground/80">
                      {d.getMonth() + 1}/
                    </span>
                  ) : null}
                  <span>{d.getDate()}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 本体行 */}
          {bars.map((row) => (
            <div
              key={row.node.id}
              className="flex border-b border-border/70"
              style={{ height: ROW_H }}
            >
              <div
                className="flex shrink-0 items-center gap-0.5 border-r border-border bg-muted/15 py-1 pr-1 text-sm"
                style={{
                  width: LABEL_W,
                  paddingLeft: 4 + row.depth * 14,
                }}
              >
                {idsWithChildren.has(row.node.id) ? (
                  <button
                    type="button"
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    aria-expanded={!collapsedWbsIds.has(row.node.id)}
                    aria-label={
                      collapsedWbsIds.has(row.node.id)
                        ? `${row.node.name} の子を展開`
                        : `${row.node.name} の子を折りたたむ`
                    }
                    onClick={() => toggleWbsCollapsed(row.node.id)}
                  >
                    {collapsedWbsIds.has(row.node.id) ? (
                      <ChevronRight className="size-4" strokeWidth={2} />
                    ) : (
                      <ChevronDown className="size-4" strokeWidth={2} />
                    )}
                  </button>
                ) : (
                  <span className="size-7 shrink-0" aria-hidden />
                )}
                <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
                  {canEditSchedule ? (
                    <EditableNodeName
                      node={row.node}
                      projectId={projectId!}
                      onError={setScheduleError}
                      onInvalidate={invalidateSchedule}
                    />
                  ) : (
                    <span className="min-w-0 truncate font-medium text-foreground">
                      {row.node.name}
                    </span>
                  )}
                  {progressByNodeId ? (
                    <ProgressLabel
                      p={
                        progressByNodeId.get(row.node.id) ?? {
                          done: 0,
                          total: 0,
                        }
                      }
                    />
                  ) : null}
                </div>
                {canEditSchedule ? (
                  <>
                    <PlusAddChild
                      projectId={projectId!}
                      parentId={row.node.id}
                      onError={setScheduleError}
                      onInvalidate={invalidateSchedule}
                    />
                    {idsWithChildren.has(row.node.id) ? (
                      <span className="size-7 shrink-0" aria-hidden />
                    ) : (
                      <LeafDeleteButton
                        projectId={projectId!}
                        node={row.node}
                        onError={setScheduleError}
                        onInvalidate={invalidateSchedule}
                      />
                    )}
                  </>
                ) : null}
              </div>
              <div
                className="relative bg-background/50"
                style={{ width: numDays * DAY_W, height: ROW_H }}
              >
                {days.map((d, i) => (
                  <div
                    key={i}
                    className={cn(
                      'absolute top-0 h-full border-r border-border/40',
                      startOfDay(d).getDay() === 0 ||
                        startOfDay(d).getDay() === 6
                        ? 'bg-muted/30'
                        : '',
                    )}
                    style={{ left: i * DAY_W, width: DAY_W }}
                  />
                ))}
                <GanttBar
                  left={row.left - LABEL_W}
                  width={row.width}
                  progress={
                    progressByNodeId?.get(row.node.id) ?? { done: 0, total: 0 }
                  }
                  dateTitle={`${formatDayLabel(row.start)} 〜 ${formatDayLabel(row.end)}`}
                  progressEnabled={progressByNodeId != null}
                  editMode={canEditSchedule}
                />
                {canEditSchedule ? (
                  <div
                    className="absolute inset-0 z-[5] flex"
                    title="ドラッグで開始〜終了日を設定"
                  >
                    {days.map((_, i) => (
                      <div
                        key={i}
                        role="presentation"
                        className={cn(
                          'h-full shrink-0 cursor-crosshair select-none',
                          isDayInDragRange(row.node.id, i) &&
                            'bg-primary/40 ring-1 ring-inset ring-primary/50',
                        )}
                        style={{ width: DAY_W }}
                        onMouseDown={(e) => {
                          e.preventDefault()
                          onRangeMouseDown(row.node.id, i)
                        }}
                        onMouseEnter={() =>
                          onRangeMouseEnter(row.node.id, i)
                        }
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ))}

          {/* 依存ライン + 今日列（ヘッダー直線 + 行ごと進捗イナズマ） */}
          <svg
            className="pointer-events-none absolute left-0 top-0 overflow-visible"
            width={totalW}
            height={totalH}
            aria-hidden
          >
            {dependencyPaths.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                className="stroke-primary"
                strokeWidth={1.25}
                strokeOpacity={0.4}
                strokeDasharray="3 2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {todayLightningLayers.headerGuideD ? (
              <path
                d={todayLightningLayers.headerGuideD}
                fill="none"
                stroke="hsl(38 92% 50%)"
                strokeWidth={1}
                strokeOpacity={0.38}
                strokeLinecap="round"
              />
            ) : null}
            {todayLightningLayers.rowMarks.map((row) =>
              row.kind === 'line' ? (
                <path
                  key={row.id}
                  d={row.d}
                  fill="none"
                  stroke="hsl(38 92% 50%)"
                  strokeWidth={1}
                  strokeOpacity={0.38}
                  strokeLinecap="round"
                />
              ) : (
                <path
                  key={row.id}
                  d={row.d}
                  fill="none"
                  stroke="hsl(38 92% 50%)"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="drop-shadow-[0_0_3px_rgba(250,204,21,0.4)]"
                />
              ),
            )}
          </svg>
        </div>
      </div>
      <p className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
        左の矢印で子ノードを折りたたみ／展開。バー内の緑は完了率（子ノード配下のチケット件数で親へロールアップ）。ガントの破線は親子
        WBS の依存。今日列は日付行に細い直線、進捗のある行は完了率に応じて今日列上で下から琥珀のイナズマ。チケット未連携・0%は同系の細い縦線（上のチェックで表示切替）。
        {canEditSchedule
          ? ' 編集モード: 名前はダブルクリック。期間は日付列をドラッグ（端に寄せると横スクロール）。＋は子追加、−は子なしのみ削除。親・並びは「WBS を編集」。'
          : ''}
      </p>
    </div>
  )
}
