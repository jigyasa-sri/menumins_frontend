import { useMemo, useState } from 'react'
import { ArrowUpDown, Eye, Pencil, Plus, Trash2, UtensilsCrossed } from 'lucide-react'
import { toast } from 'sonner'
import {
  PICK_A_BRANCH,
  useCategories,
  useDeleteCategory,
  useMenuScope,
} from '@/api/menuCategories.queries'
import type { MenuCategory } from '@/api/menuCategories.types'
import { Badge } from '@/components/common/Badge'
import { ButtonLink } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { Select, type SelectItem } from '@/components/common/Select'
import { ListLayout, type ListColumn } from '@/components/list/ListLayout'
import { RowActions } from '@/components/list/RowActions'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE, formatDate } from '@/lib/format'
import { usePagePermission } from '@/store/auth.store'
import {
  CATEGORY_CREATE_PATH,
  CATEGORY_REORDER_PATH,
  categoryEditPath,
  categoryPath,
} from '@/pages/menu/categories/categories.routes'
import { itemsPath } from '@/pages/menu/items/items.routes'

type StatusFilter = 'all' | 'active' | 'inactive'

const STATUS_OPTIONS: SelectItem<StatusFilter>[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function CategoryListPage() {
  const { canView, can } = usePagePermission('MENU_CATEGORIES')
  const { canView: canViewItems } = usePagePermission('MENU_ITEMS')
  const scope = useMenuScope()
  const { data, isPending, isFetching, error, refetch } = useCategories()
  const deleteCategory = useDeleteCategory()

  const [status, setStatus] = useState<StatusFilter>('all')
  // The row being confirmed, so the dialog can name it even as the list refetches
  const [categoryToDelete, setCategoryToDelete] = useState<MenuCategory | null>(null)

  const canEdit = can('UPDATE')
  const canDelete = can('DELETE')
  const needsBranch = scope === null

  const categories = useMemo(() => {
    const all = data ?? []
    if (status === 'all') return all
    return all.filter((category) => category.is_active === (status === 'active'))
  }, [data, status])

  const columns = useMemo<ListColumn<MenuCategory>[]>(
    () => [
      {
        key: 'display_order',
        header: 'Order',
        align: 'right',
        width: 'w-[80px]',
        sortValue: (category) => category.display_order,
        cell: (category) => (
          <span className="text-muted-foreground tabular-nums">
            {category.display_order}
          </span>
        ),
      },
      {
        key: 'category_name',
        header: 'Category',
        sortValue: (category) => category.category_name,
        searchValue: (category) =>
          `${category.category_name} ${category.description ?? ''}`,
        cell: (category) => (
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-semibold">{category.category_name}</span>
            <span className="line-clamp-1 text-[12px] text-muted-foreground">
              {category.description ?? EMPTY_VALUE}
            </span>
          </div>
        ),
      },
      {
        key: 'is_active',
        header: 'Status',
        width: 'w-[120px]',
        sortValue: (category) => category.is_active,
        cell: (category) => (
          <Badge variant={category.is_active ? 'success' : 'neutral'}>
            {category.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
      {
        key: 'modify_on',
        header: 'Last updated',
        width: 'w-[140px]',
        hideOnMobile: true,
        sortValue: (category) => category.modify_on ?? category.created_on,
        cell: (category) => formatDate(category.modify_on ?? category.created_on),
      },
    ],
    [],
  )

  async function handleDelete() {
    if (!categoryToDelete) return
    try {
      await deleteCategory.mutateAsync(categoryToDelete.category_id)
      toast.success(`${categoryToDelete.category_name} deleted`)
      setCategoryToDelete(null)
    } catch (err) {
      setCategoryToDelete(null)
      toast.error(getApiErrorMessage(err, 'Could not delete this category.'))
    }
  }

  if (!canView) return <NoAccess what="the menu categories page" />

  const addButton = can('ADD') ? (
    <ButtonLink to={CATEGORY_CREATE_PATH}>
      <Plus className="size-4" aria-hidden="true" />
      Add category
    </ButtonLink>
  ) : null

  const branchName = data?.[0]?.branch_name

  return (
    <>
      <ListLayout
        title="Menu categories"
        description={
          branchName
            ? `Sections of the menu at ${branchName}.`
            : 'Sections of the menu, e.g. Hot Coffee or Desserts.'
        }
        actions={
          needsBranch ? null : (
            <>
              {canEdit && (data?.length ?? 0) > 1 && (
                <ButtonLink to={CATEGORY_REORDER_PATH} variant="secondary">
                  <ArrowUpDown className="size-4" aria-hidden="true" />
                  Reorder
                </ButtonLink>
              )}
              {addButton}
            </>
          )
        }
        emptyAction={addButton}
        emptyTitle="No categories yet"
        emptyDescription="Add the sections of your menu, e.g. Hot Coffee, Snacks, Desserts."
        searchPlaceholder="Search categories..."
        columns={columns}
        rows={categories}
        rowKey={(category) => category.category_id}
        isLoading={isPending && !needsBranch}
        isRefreshing={isFetching}
        error={
          needsBranch
            ? PICK_A_BRANCH
            : error
              ? getApiErrorMessage(error, 'Could not load categories.')
              : undefined
        }
        onRetry={needsBranch ? undefined : () => void refetch()}
        filters={
          needsBranch ? null : (
            <Select
              label="Filter by status"
              value={status}
              options={STATUS_OPTIONS}
              onChange={setStatus}
              className="w-[150px]"
            />
          )
        }
        rowActions={(category) => (
          <RowActions
            actions={[
              {
                label: 'View category',
                icon: Eye,
                to: categoryPath(category.category_id),
              },
              {
                label: 'View items',
                icon: UtensilsCrossed,
                to: itemsPath(category.category_id),
                hidden: !canViewItems,
              },
              {
                label: 'Edit category',
                icon: Pencil,
                to: categoryEditPath(category.category_id),
                hidden: !canEdit,
              },
              {
                label: 'Delete category',
                icon: Trash2,
                variant: 'destructive',
                hidden: !canDelete,
                onClick: () => setCategoryToDelete(category),
              },
            ]}
          />
        )}
      />

      <ConfirmDialog
        open={categoryToDelete !== null}
        title="Delete this category?"
        description={
          categoryToDelete && (
            <>
              <strong>{categoryToDelete.category_name}</strong> will be removed for
              good. A category that still has items cannot be deleted; set it to
              Inactive to hide it instead.
            </>
          )
        }
        confirmLabel="Delete category"
        isWorking={deleteCategory.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setCategoryToDelete(null)}
      />
    </>
  )
}
