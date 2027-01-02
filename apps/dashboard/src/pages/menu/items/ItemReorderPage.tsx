import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from 'cn'
import { PICK_A_BRANCH, useMenuScope } from '@/api/menuCategories.queries'
import { useItems, useReorderItems } from '@/api/menuItems.queries'
import type { MenuItem } from '@/api/menuItems.types'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorBlock, LoadingBlock } from '@/components/common/QueryState'
import { Select, type SelectItem } from '@/components/common/Select'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import {
  BACK_TO_ITEMS,
  CATEGORY_PARAM,
  itemsPath,
  parseCategoryParam,
} from '@/pages/menu/items/items.routes'
import { FoodTypeMark, ItemImage } from '@/pages/menu/items/itemDisplay'
import { formatPrice } from '@/pages/menu/items/itemFormat'
import { changedOrders, moveItem, sameOrder } from '@/pages/menu/reorder'

const idOf = (item: MenuItem) => item.item_id

/**
 * Items are ordered within their category, so the screen orders one category at a
 * time: pick it, then drag the items (or use the arrows).
 */
export function ItemReorderPage() {
  const { canView, can } = usePagePermission('MENU_ITEMS')
  const scope = useMenuScope()
  const { data, isPending, error, refetch, dataUpdatedAt } = useItems()
  const [searchParams, setSearchParams] = useSearchParams()

  // Categories that have items, in menu order (the API sorts items that way)
  const categories = useMemo<SelectItem<number>[]>(() => {
    const seen = new Map<number, string>()
    for (const item of data ?? []) {
      if (!seen.has(item.category_id)) {
        seen.set(
          item.category_id,
          item.category_is_active ? item.category_name : `${item.category_name} (inactive)`,
        )
      }
    }
    return [...seen].map(([value, label]) => ({ value, label }))
  }, [data])

  if (!canView || !can('UPDATE')) return <NoAccess what="reordering menu items" />

  if (scope === null || isPending || error || !data) {
    return (
      <div className="flex max-w-[820px] flex-col gap-4">
        <PageHeader title="Reorder items" backTo={BACK_TO_ITEMS} />
        <div className="rounded-2xl border border-border bg-card">
          {scope === null || error ? (
            <ErrorBlock
              message={
                scope === null
                  ? PICK_A_BRANCH
                  : getApiErrorMessage(error, 'Could not load items.')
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

  if (categories.length === 0) {
    return (
      <div className="flex max-w-[820px] flex-col gap-4">
        <PageHeader title="Reorder items" backTo={BACK_TO_ITEMS} />
        <div className="rounded-2xl border border-border bg-card">
          <ErrorBlock message="This branch has no items yet." />
        </div>
      </div>
    )
  }

  const asked = parseCategoryParam(searchParams.get(CATEGORY_PARAM))
  const categoryId = categories.some((category) => category.value === asked)
    ? (asked as number)
    : categories[0].value

  const selectCategory = (id: number) =>
    setSearchParams(
      (params) => {
        params.set(CATEGORY_PARAM, String(id))
        return params
      },
      { replace: true },
    )

  return (
    <ReorderEditor
      // Another branch or category, or fresh data after a save, starts over
      key={`${scope.branchId}-${categoryId}-${dataUpdatedAt}`}
      categoryId={categoryId}
      categories={categories}
      onCategoryChange={selectCategory}
      items={data.filter((item) => item.category_id === categoryId)}
    />
  )
}

function ReorderEditor({
  categoryId,
  categories,
  onCategoryChange,
  items,
}: {
  categoryId: number
  categories: SelectItem<number>[]
  onCategoryChange: (id: number) => void
  items: MenuItem[]
}) {
  const navigate = useNavigate()
  const reorder = useReorderItems()
  const [rows, setRows] = useState(items)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [confirmingLeave, setConfirmingLeave] = useState(false)

  const isDirty = !sameOrder(rows, items, idOf)
  const backTo = itemsPath(categoryId)

  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const move = (from: number, to: number) => setRows((list) => moveItem(list, from, to))

  async function handleSave() {
    const changes = changedOrders(rows, idOf, (item) => item.display_order).map(
      ({ id, display_order }) => ({ item_id: id, display_order }),
    )
    try {
      await reorder.mutateAsync(changes)
      toast.success('Item order saved')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save the order.'))
    }
  }

  function leave() {
    if (isDirty) setConfirmingLeave(true)
    else navigate(backTo)
  }

  return (
    <div className="flex max-w-[820px] flex-col gap-4">
      <PageHeader
        title="Reorder items"
        description="Pick a category, then drag its items or use the arrows. The menu shows them top to bottom."
      >
        <Button variant="secondary" onClick={leave}>
          Back to items
        </Button>
        {isDirty && (
          <Button variant="ghost" onClick={() => setRows(items)}>
            Discard changes
          </Button>
        )}
        <Button loading={reorder.isPending} disabled={!isDirty} onClick={() => void handleSave()}>
          Save order
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <Select
          label="Category"
          value={categoryId}
          options={categories}
          onChange={onCategoryChange}
          disabled={isDirty}
          className="w-[240px]"
        />
        {isDirty && (
          <span className="text-[13px] text-muted-foreground">
            Save or discard this order before picking another category.
          </span>
        )}
      </div>

      <ol className="overflow-hidden rounded-2xl border border-border bg-card">
        {rows.map((item, index) => (
          <li
            key={item.item_id}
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
              'flex items-center gap-3 border-b border-border px-4 py-2.5 last:border-b-0',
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
            <ItemImage url={item.image_url} name={item.item_name} className="size-9" />
            <FoodTypeMark type={item.food_type} />
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">
              {item.item_name}
            </span>
            <span className="hidden text-[13px] tabular-nums text-muted-foreground sm:inline">
              {formatPrice(item.price, item.currency_code)}
            </span>
            {!item.is_active && <Badge variant="neutral">Inactive</Badge>}
            {!item.is_available && <Badge variant="destructive">Out of stock</Badge>}
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={`Move ${item.item_name} up`}
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Move ${item.item_name} down`}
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
        onConfirm={() => navigate(backTo)}
        onCancel={() => setConfirmingLeave(false)}
      />
    </div>
  )
}
