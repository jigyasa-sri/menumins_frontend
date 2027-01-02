import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowUpDown, Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from 'cn'
import { PICK_A_BRANCH, useMenuScope } from '@/api/menuCategories.queries'
import {
  useDeleteItem,
  useItems,
  useSetItemsAvailability,
} from '@/api/menuItems.queries'
import type { MenuItem } from '@/api/menuItems.types'
import { Badge } from '@/components/common/Badge'
import { Button, ButtonLink } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { Select, type SelectItem } from '@/components/common/Select'
import { ListLayout, type ListColumn } from '@/components/list/ListLayout'
import { RowActions } from '@/components/list/RowActions'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE, formatDate } from '@/lib/format'
import { usePagePermission } from '@/store/auth.store'
import {
  CATEGORY_PARAM,
  itemCreatePath,
  itemEditPath,
  itemPath,
  itemReorderPath,
  parseCategoryParam,
} from '@/pages/menu/items/items.routes'
import { FoodTypeMark, ItemImage } from '@/pages/menu/items/itemDisplay'
import { formatPrice } from '@/pages/menu/items/itemFormat'

type StockFilter = 'all' | 'in' | 'out'
type StatusFilter = 'all' | 'active' | 'inactive'

const STOCK_OPTIONS: SelectItem<StockFilter>[] = [
  { value: 'all', label: 'All stock' },
  { value: 'in', label: 'In stock' },
  { value: 'out', label: 'Out of stock' },
]

const STATUS_OPTIONS: SelectItem<StatusFilter>[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

const ALL_CATEGORIES = 0

export function ItemListPage() {
  const { canView, can } = usePagePermission('MENU_ITEMS')
  const scope = useMenuScope()
  const { data, isPending, isFetching, error, refetch } = useItems()
  const deleteItem = useDeleteItem()
  const setAvailability = useSetItemsAvailability()
  const [searchParams, setSearchParams] = useSearchParams()

  const [stock, setStock] = useState<StockFilter>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [selected, setSelected] = useState<Set<string | number>>(new Set())
  // The row being confirmed, so the dialog can name it even as the list refetches
  const [itemToDelete, setItemToDelete] = useState<MenuItem | null>(null)

  const canEdit = can('UPDATE')
  const canDelete = can('DELETE')
  const needsBranch = scope === null
  const categoryId = parseCategoryParam(searchParams.get(CATEGORY_PARAM)) ?? ALL_CATEGORIES

  // Categories that have items, in menu order (the API sorts items that way)
  const categoryOptions = useMemo<SelectItem<number>[]>(() => {
    const seen = new Map<number, string>()
    for (const item of data ?? []) {
      if (!seen.has(item.category_id)) {
        seen.set(
          item.category_id,
          item.category_is_active ? item.category_name : `${item.category_name} (inactive)`,
        )
      }
    }
    return [
      { value: ALL_CATEGORIES, label: 'All categories' },
      ...[...seen].map(([value, label]) => ({ value, label })),
    ]
  }, [data])

  const items = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (categoryId === ALL_CATEGORIES || item.category_id === categoryId) &&
          (stock === 'all' || item.is_available === (stock === 'in')) &&
          (status === 'all' || item.is_active === (status === 'active')),
      ),
    [data, categoryId, stock, status],
  )

  // Ticks on rows a filter has hidden do not count
  const visibleSelected = useMemo(
    () => new Set(items.map((item) => item.item_id).filter((id) => selected.has(id))),
    [items, selected],
  )

  function setCategory(id: number) {
    setSearchParams(
      (params) => {
        if (id === ALL_CATEGORIES) params.delete(CATEGORY_PARAM)
        else params.set(CATEGORY_PARAM, String(id))
        return params
      },
      { replace: true },
    )
  }

  async function markStock(itemIds: number[], isAvailable: boolean, label: string) {
    try {
      await setAvailability.mutateAsync({ itemIds, isAvailable })
      toast.success(`${label} marked ${isAvailable ? 'in stock' : 'out of stock'}`)
      return true
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not change the stock.'))
      return false
    }
  }

  async function markSelected(isAvailable: boolean) {
    const ids = [...visibleSelected] as number[]
    const label = ids.length === 1 ? '1 item' : `${ids.length} items`
    if (await markStock(ids, isAvailable, label)) setSelected(new Set())
  }

  // Built each render: the stock button calls the mutation of this render
  const columns: ListColumn<MenuItem>[] = [
      {
        key: 'item_name',
        header: 'Item',
        sortValue: (item) => item.item_name,
        searchValue: (item) => `${item.item_name} ${item.description ?? ''}`,
        cell: (item) => (
          <div className="flex min-w-0 items-center gap-3">
            <ItemImage url={item.image_url} name={item.item_name} className="size-10" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-1.5 font-semibold">
                <FoodTypeMark type={item.food_type} />
                <span className="truncate">{item.item_name}</span>
              </span>
              <span className="line-clamp-1 text-[12px] text-muted-foreground">
                {item.description ?? EMPTY_VALUE}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: 'category_name',
        header: 'Category',
        width: 'w-[170px]',
        hideOnMobile: true,
        sortValue: (item) => item.category_name,
        searchValue: (item) => item.category_name,
        cell: (item) => (
          <div className="flex flex-col items-start gap-1">
            <span>{item.category_name}</span>
            {!item.category_is_active && (
              <Badge variant="warning">Category inactive</Badge>
            )}
          </div>
        ),
      },
      {
        key: 'price',
        header: 'Price',
        align: 'right',
        width: 'w-[110px]',
        sortValue: (item) => item.price,
        cell: (item) => (
          <span className="font-semibold tabular-nums">
            {formatPrice(item.price, item.currency_code)}
          </span>
        ),
      },
      {
        key: 'is_available',
        header: 'Stock',
        width: 'w-[140px]',
        sortValue: (item) => item.is_available,
        cell: (item) =>
          canEdit ? (
            <button
              type="button"
              aria-pressed={item.is_available}
              aria-label={`${item.item_name}: ${
                item.is_available ? 'in stock' : 'out of stock'
              }. Change`}
              title={item.is_available ? 'Mark out of stock' : 'Mark in stock'}
              onClick={() =>
                void markStock([item.item_id], !item.is_available, item.item_name)
              }
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold transition-opacity hover:opacity-80',
                item.is_available
                  ? 'bg-success text-success-foreground'
                  : 'bg-destructive/10 text-destructive',
              )}
            >
              <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
              {item.is_available ? 'In stock' : 'Out of stock'}
            </button>
          ) : (
            <Badge variant={item.is_available ? 'success' : 'destructive'}>
              {item.is_available ? 'In stock' : 'Out of stock'}
            </Badge>
          ),
      },
      {
        key: 'is_active',
        header: 'Status',
        width: 'w-[110px]',
        sortValue: (item) => item.is_active,
        cell: (item) => (
          <Badge variant={item.is_active ? 'success' : 'neutral'}>
            {item.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
      {
        key: 'modify_on',
        header: 'Last updated',
        width: 'w-[130px]',
        hideOnMobile: true,
        sortValue: (item) => item.modify_on ?? item.created_on,
        cell: (item) => formatDate(item.modify_on ?? item.created_on),
      },
  ]

  async function handleDelete() {
    if (!itemToDelete) return
    try {
      await deleteItem.mutateAsync(itemToDelete.item_id)
      toast.success(`${itemToDelete.item_name} deleted`)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete this item.'))
    }
    setItemToDelete(null)
  }

  if (!canView) return <NoAccess what="the menu items page" />

  const filterCategory = categoryId === ALL_CATEGORIES ? null : categoryId
  const addButton = can('ADD') ? (
    <ButtonLink to={itemCreatePath(filterCategory)}>
      <Plus className="size-4" aria-hidden="true" />
      Add item
    </ButtonLink>
  ) : null

  const branchName = data?.[0]?.branch_name
  const count = visibleSelected.size

  return (
    <>
      <ListLayout
        title="Menu items"
        description={
          branchName
            ? `Dishes and drinks on the menu at ${branchName}.`
            : 'Dishes and drinks on the menu, with price, stock and status.'
        }
        actions={
          needsBranch ? null : (
            <>
              {canEdit && (data?.length ?? 0) > 1 && (
                <ButtonLink to={itemReorderPath(filterCategory)} variant="secondary">
                  <ArrowUpDown className="size-4" aria-hidden="true" />
                  Reorder
                </ButtonLink>
              )}
              {addButton}
            </>
          )
        }
        emptyAction={addButton}
        emptyTitle={(data?.length ?? 0) > 0 ? 'No items match' : 'No items yet'}
        emptyDescription={
          (data?.length ?? 0) > 0
            ? 'Try another category, stock or status.'
            : 'Add the dishes and drinks of your menu. Add its categories first.'
        }
        searchPlaceholder="Search items..."
        columns={columns}
        rows={items}
        rowKey={(item) => item.item_id}
        pageSize={25}
        isLoading={isPending && !needsBranch}
        isRefreshing={isFetching}
        error={
          needsBranch
            ? PICK_A_BRANCH
            : error
              ? getApiErrorMessage(error, 'Could not load items.')
              : undefined
        }
        onRetry={needsBranch ? undefined : () => void refetch()}
        selection={
          canEdit
            ? {
                selected: visibleSelected,
                onChange: setSelected,
                rowLabel: (item) => item.item_name,
              }
            : undefined
        }
        filters={
          needsBranch ? null : count > 0 ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted px-3 py-1.5">
              <span className="text-[13px] font-semibold">{count} selected</span>
              <Button
                size="sm"
                variant="secondary"
                loading={setAvailability.isPending}
                onClick={() => void markSelected(true)}
              >
                Mark in stock
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={setAvailability.isPending}
                onClick={() => void markSelected(false)}
              >
                Mark out of stock
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                Clear
              </Button>
            </div>
          ) : (
            <>
              <Select
                label="Filter by category"
                value={categoryId}
                options={categoryOptions}
                onChange={setCategory}
                className="w-[190px]"
              />
              <Select
                label="Filter by stock"
                value={stock}
                options={STOCK_OPTIONS}
                onChange={setStock}
                className="w-[140px]"
              />
              <Select
                label="Filter by status"
                value={status}
                options={STATUS_OPTIONS}
                onChange={setStatus}
                className="w-[140px]"
              />
            </>
          )
        }
        rowActions={(item) => (
          <RowActions
            actions={[
              { label: 'View item', icon: Eye, to: itemPath(item.item_id) },
              {
                label: 'Edit item',
                icon: Pencil,
                to: itemEditPath(item.item_id),
                hidden: !canEdit,
              },
              {
                label: 'Delete item',
                icon: Trash2,
                variant: 'destructive',
                hidden: !canDelete,
                onClick: () => setItemToDelete(item),
              },
            ]}
          />
        )}
      />

      <ConfirmDialog
        open={itemToDelete !== null}
        title="Delete this item?"
        description={
          itemToDelete && (
            <>
              <strong>{itemToDelete.item_name}</strong> will be removed from the menu for
              good. To take it off for a while, mark it out of stock or set it to
              Inactive instead.
            </>
          )
        }
        confirmLabel="Delete item"
        isWorking={deleteItem.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setItemToDelete(null)}
      />
    </>
  )
}
