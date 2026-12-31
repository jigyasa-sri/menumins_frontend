import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from 'cn'
import {
  PICK_A_BRANCH,
  useCategories,
  useMenuScope,
  useReorderCategories,
} from '@/api/menuCategories.queries'
import type { MenuCategory } from '@/api/menuCategories.types'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorBlock, LoadingBlock } from '@/components/common/QueryState'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import {
  BACK_TO_CATEGORIES,
  CATEGORIES_PATH,
} from '@/pages/menu/categories/categories.routes'
import { changedOrders, moveItem, sameOrder } from '@/pages/menu/categories/reorder'

const idOf = (category: MenuCategory) => category.category_id

/** Drag the categories (or use the arrows) into the order the menu shows them in. */
export function CategoryReorderPage() {
  const { canView, can } = usePagePermission('MENU_CATEGORIES')
  const scope = useMenuScope()
  const { data, isPending, error, refetch, dataUpdatedAt } = useCategories()

  if (!canView || !can('UPDATE')) return <NoAccess what="reordering menu categories" />

  if (scope === null || isPending || error || !data) {
    return (
      <div className="flex max-w-[820px] flex-col gap-4">
        <PageHeader title="Reorder categories" backTo={BACK_TO_CATEGORIES} />
        <div className="rounded-2xl border border-border bg-card">
          {scope === null || error ? (
            <ErrorBlock
              message={
                scope === null
                  ? PICK_A_BRANCH
                  : getApiErrorMessage(error, 'Could not load categories.')
              }
              onRetry={scope === null ? undefined : () => void refetch()}
            />
          ) : (
            <LoadingBlock />
          )}
        </div>
      </div>
    )
  }

  // Fresh data (another branch, or after a save) starts the editor over
  return <ReorderEditor key={`${scope.branchId}-${dataUpdatedAt}`} categories={data} />
}

function ReorderEditor({ categories }: { categories: MenuCategory[] }) {
  const navigate = useNavigate()
  const reorder = useReorderCategories()
  const [rows, setRows] = useState(categories)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [confirmingLeave, setConfirmingLeave] = useState(false)

  const isDirty = !sameOrder(rows, categories, idOf)

  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const move = (from: number, to: number) => setRows((list) => moveItem(list, from, to))

  async function handleSave() {
    const items = changedOrders(rows, idOf, (category) => category.display_order).map(
      ({ id, display_order }) => ({ category_id: id, display_order }),
    )
    try {
      await reorder.mutateAsync(items)
      toast.success('Category order saved')
      navigate(CATEGORIES_PATH)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save the order.'))
    }
  }

  function leave() {
    if (isDirty) setConfirmingLeave(true)
    else navigate(CATEGORIES_PATH)
  }

  return (
    <div className="flex max-w-[820px] flex-col gap-4">
      <PageHeader
        title="Reorder categories"
        description="Drag a category, or use the arrows. The menu shows them top to bottom."
      >
        <Button variant="secondary" onClick={leave}>
          Cancel
        </Button>
        {isDirty && (
          <Button variant="ghost" onClick={() => setRows(categories)}>
            Discard changes
          </Button>
        )}
        <Button loading={reorder.isPending} disabled={!isDirty} onClick={() => void handleSave()}>
          Save order
        </Button>
      </PageHeader>

      <ol className="overflow-hidden rounded-2xl border border-border bg-card">
        {rows.map((category, index) => (
          <li
            key={category.category_id}
            draggable
            onDragStart={(event) => {
              setDragIndex(index)
              event.dataTransfer.effectAllowed = 'move'
            }}
            onDragOver={(event) => {
              event.preventDefault()
              if (dragIndex === null || dragIndex === index) return
              move(dragIndex, index)
              setDragIndex(index)
            }}
            onDragEnd={() => setDragIndex(null)}
            className={cn(
              'flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0',
              dragIndex === index && 'bg-muted opacity-70',
            )}
          >
            <GripVertical
              className="size-4 shrink-0 cursor-grab text-muted-foreground"
              aria-hidden="true"
            />
            <span className="w-7 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">
              {category.category_name}
            </span>
            {!category.is_active && <Badge variant="neutral">Inactive</Badge>}
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={`Move ${category.category_name} up`}
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Move ${category.category_name} down`}
                disabled={index === rows.length - 1}
                onClick={() => move(index, index + 1)}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <ArrowDown className="size-4" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      <ConfirmDialog
        open={confirmingLeave}
        title="Leave without saving?"
        description="The new order will be lost."
        confirmLabel="Leave"
        onConfirm={() => navigate(CATEGORIES_PATH)}
        onCancel={() => setConfirmingLeave(false)}
      />
    </div>
  )
}
