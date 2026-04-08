import { Link, useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'

import {
  createWbsNode,
  deleteWbsNode,
  updateWbsNode,
} from '#/features/schedule/repository'
import type { WbsNodeRow } from '#/features/schedule/types'
import {
  buildChildrenMap,
  collectDescendantIds,
  flattenWbs,
} from '#/features/schedule/wbs-tree'
import { cn } from '#/shared/utils'

type WbsEditPageProps = {
  projectId: string
  nodes: WbsNodeRow[]
}

function parentSelectOptions(
  flat: ReturnType<typeof flattenWbs>,
  byParent: ReturnType<typeof buildChildrenMap>,
  excludeNodeId: string,
): { value: string; label: string }[] {
  const blocked = new Set<string>([
    excludeNodeId,
    ...collectDescendantIds(excludeNodeId, byParent),
  ])
  const opts: { value: string; label: string }[] = [
    { value: '', label: '（ルート）' },
  ]
  for (const r of flat) {
    if (blocked.has(r.node.id)) continue
    const pad = '\u3000'.repeat(r.depth)
    opts.push({ value: r.node.id, label: `${pad}${r.node.name}` })
  }
  return opts
}

function allParentOptionsForNew(
  flat: ReturnType<typeof flattenWbs>,
): { value: string; label: string }[] {
  const opts: { value: string; label: string }[] = [
    { value: '', label: '（ルート）' },
  ]
  for (const r of flat) {
    const pad = '\u3000'.repeat(r.depth)
    opts.push({ value: r.node.id, label: `${pad}${r.node.name}` })
  }
  return opts
}

function NodeRowEditor({
  projectId,
  row,
  parentOptions,
  disabled,
  onBusy,
  onMessage,
  onDone,
}: {
  projectId: string
  row: { node: WbsNodeRow; depth: number }
  parentOptions: { value: string; label: string }[]
  disabled: boolean
  onBusy: (v: boolean) => void
  onMessage: (m: string | null) => void
  onDone: () => Promise<void>
}) {
  const n = row.node
  const [name, setName] = useState(n.name)
  const [parentId, setParentId] = useState<string | null>(n.parentId)
  const [startDate, setStartDate] = useState(n.startDate ?? '')
  const [endDate, setEndDate] = useState(n.endDate ?? '')
  const [sortOrder, setSortOrder] = useState(String(n.sortOrder))

  useEffect(() => {
    setName(n.name)
    setParentId(n.parentId)
    setStartDate(n.startDate ?? '')
    setEndDate(n.endDate ?? '')
    setSortOrder(String(n.sortOrder))
  }, [n])

  const save = async () => {
    onMessage(null)
    const so = Number(sortOrder)
    if (!Number.isFinite(so)) {
      onMessage('並び順は数値にしてください')
      return
    }
    onBusy(true)
    try {
      await updateWbsNode({
        data: {
          projectId,
          id: n.id,
          name,
          parentId,
          startDate: startDate || null,
          endDate: endDate || null,
          sortOrder: so,
        },
      })
      await onDone()
    } catch (e) {
      onMessage(e instanceof Error ? e.message : '保存に失敗しました')
    } finally {
      onBusy(false)
    }
  }

  const remove = async () => {
    if (
      !window.confirm(
        `「${n.name}」を削除しますか？子ノードは一つ上の階層に付け替えられます。`,
      )
    ) {
      return
    }
    onMessage(null)
    onBusy(true)
    try {
      await deleteWbsNode({ data: { projectId, id: n.id } })
      await onDone()
    } catch (e) {
      onMessage(e instanceof Error ? e.message : '削除に失敗しました')
    } finally {
      onBusy(false)
    }
  }

  return (
    <tr className="border-b border-border/70">
      <td
        className="py-2 pr-2 align-middle text-sm"
        style={{ paddingLeft: 8 + row.depth * 12 }}
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={disabled}
          className="w-full min-w-[8rem] rounded-md border border-input bg-background px-2 py-1.5 text-sm"
        />
      </td>
      <td className="py-2 pr-2 align-middle">
        <select
          value={parentId ?? ''}
          onChange={(e) =>
            setParentId(e.target.value === '' ? null : e.target.value)
          }
          disabled={disabled}
          className="max-w-[14rem] rounded-md border border-input bg-background px-2 py-1.5 text-sm"
        >
          {parentOptions.map((o) => (
            <option key={o.value || 'root'} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </td>
      <td className="py-2 pr-2 align-middle">
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          disabled={disabled}
          className="w-full min-w-[9rem] rounded-md border border-input bg-background px-2 py-1.5 text-sm"
        />
      </td>
      <td className="py-2 pr-2 align-middle">
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          disabled={disabled}
          className="w-full min-w-[9rem] rounded-md border border-input bg-background px-2 py-1.5 text-sm"
        />
      </td>
      <td className="py-2 pr-2 align-middle">
        <input
          type="text"
          inputMode="numeric"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          disabled={disabled}
          className="w-16 rounded-md border border-input bg-background px-2 py-1.5 text-sm tabular-nums"
        />
      </td>
      <td className="py-2 align-middle">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => void save()}
            disabled={disabled}
            className="rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            保存
          </button>
          <button
            type="button"
            onClick={() => void remove()}
            disabled={disabled}
            className="rounded-md border border-destructive/50 bg-background px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
          >
            削除
          </button>
        </div>
      </td>
    </tr>
  )
}

export function WbsEditPage({ projectId, nodes }: WbsEditPageProps) {
  const router = useRouter()
  const [message, setMessage] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const flat = useMemo(() => flattenWbs(nodes), [nodes])
  const byParent = useMemo(() => buildChildrenMap(nodes), [nodes])

  const refresh = async () => {
    await router.invalidate()
  }

  const [newName, setNewName] = useState('')
  const [newParentId, setNewParentId] = useState<string | null>(null)
  const [newStart, setNewStart] = useState('')
  const [newEnd, setNewEnd] = useState('')

  const newParentOpts = useMemo(
    () => allParentOptionsForNew(flat),
    [flat],
  )

  const addRoot = async () => {
    setMessage(null)
    const name = newName.trim()
    if (name === '') {
      setMessage('新規ノードの名前を入力してください')
      return
    }
    setBusyId('__new__')
    try {
      await createWbsNode({
        data: {
          projectId,
          name,
          parentId: newParentId,
          startDate: newStart || null,
          endDate: newEnd || null,
        },
      })
      setNewName('')
      setNewParentId(null)
      setNewStart('')
      setNewEnd('')
      await refresh()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '追加に失敗しました')
    } finally {
      setBusyId(null)
    }
  }

  const anyBusy = busyId != null

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
      <div className="space-y-1">
        <Link
          to="/projects/$projectId/dashboard"
          params={{ projectId }}
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← ダッシュボード
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              WBS 編集
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              ノードの追加・親子・日付・並び順をまとめて編集します。保存は各行の「保存」で確定します。
            </p>
          </div>
          <Link
            to="/projects/$projectId/schedule"
            params={{ projectId }}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            WBS・ガントを表示 →
          </Link>
        </div>
      </div>

      {message ? (
        <p
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {message}
        </p>
      ) : null}

      <section
        className={cn(
          'rounded-xl border border-border bg-card p-4 shadow-sm',
        )}
      >
        <h2 className="mb-3 text-sm font-semibold text-foreground">新規追加</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="flex min-w-[10rem] flex-col gap-1 text-xs text-muted-foreground">
            親
            <select
              value={newParentId ?? ''}
              onChange={(e) =>
                setNewParentId(e.target.value === '' ? null : e.target.value)
              }
              disabled={anyBusy}
              className="rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground"
            >
              {newParentOpts.map((o) => (
                <option key={o.value || 'root'} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs text-muted-foreground">
            名前
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              disabled={anyBusy}
              placeholder="作業パッケージ名"
              className="rounded-md border border-input bg-background px-2 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            開始
            <input
              type="date"
              value={newStart}
              onChange={(e) => setNewStart(e.target.value)}
              disabled={anyBusy}
              className="rounded-md border border-input bg-background px-2 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            終了
            <input
              type="date"
              value={newEnd}
              onChange={(e) => setNewEnd(e.target.value)}
              disabled={anyBusy}
              className="rounded-md border border-input bg-background px-2 py-2 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => void addRoot()}
            disabled={anyBusy}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            追加
          </button>
        </div>
      </section>

      <section className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
              <th className="px-2 py-2">名前</th>
              <th className="px-2 py-2">親</th>
              <th className="px-2 py-2">開始日</th>
              <th className="px-2 py-2">終了日</th>
              <th className="px-2 py-2">並び</th>
              <th className="px-2 py-2">操作</th>
            </tr>
          </thead>
          <tbody>
            {flat.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-8 text-center text-sm text-muted-foreground"
                >
                  ノードがありません。上のフォームから追加してください。
                </td>
              </tr>
            ) : (
              flat.map((row) => (
                <NodeRowEditor
                  key={row.node.id}
                  projectId={projectId}
                  row={row}
                  parentOptions={parentSelectOptions(flat, byParent, row.node.id)}
                  disabled={anyBusy}
                  onBusy={(v) => setBusyId(v ? row.node.id : null)}
                  onMessage={setMessage}
                  onDone={refresh}
                />
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  )
}
