import { useParams } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { PICK_A_BRANCH, useCategory, useMenuScope } from '@/api/menuCategories.queries'
import { Badge } from '@/components/common/Badge'
import { ButtonLink } from '@/components/common/Button'
import { NoAccess } from '@/components/common/NoAccess'
import { DetailLayout, type DetailItem } from '@/components/detail/DetailLayout'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE, formatDateTime } from '@/lib/format'
import { usePagePermission } from '@/store/auth.store'
import {
  BACK_TO_CATEGORIES,
  categoryEditPath,
} from '@/pages/menu/categories/categories.routes'

export function CategoryShowPage() {
  const { categoryId: categoryIdParam } = useParams()
  const categoryId = Number(categoryIdParam)
  const { canView, can } = usePagePermission('MENU_CATEGORIES')
  const scope = useMenuScope()
  const { data: category, isPending, error, refetch } = useCategory(categoryId)

  if (!canView) return <NoAccess what="the menu categories page" />

  const items: DetailItem[] = category
    ? [
        { label: 'Category name', value: category.category_name },
        { label: 'Branch', value: category.branch_name },
        { label: 'Display order', value: category.display_order },
        {
          label: 'Status',
          value: (
            <Badge variant={category.is_active ? 'success' : 'neutral'}>
              {category.is_active ? 'Active' : 'Inactive'}
            </Badge>
          ),
        },
        { label: 'Created', value: formatDateTime(category.created_on) },
        {
          label: 'Last modified',
          value: category.modify_on ? formatDateTime(category.modify_on) : EMPTY_VALUE,
        },
        { label: 'Description', value: category.description ?? EMPTY_VALUE, wide: true },
      ]
    : []

  return (
    <DetailLayout
      title={category?.category_name ?? 'Category'}
      description={category ? `Menu category at ${category.branch_name}` : undefined}
      backTo={BACK_TO_CATEGORIES}
      actions={
        category &&
        can('UPDATE') && (
          <ButtonLink to={categoryEditPath(category.category_id)} variant="secondary">
            <Pencil className="size-4" aria-hidden="true" />
            Edit category
          </ButtonLink>
        )
      }
      items={items}
      isLoading={scope !== null && isPending}
      error={
        scope === null
          ? PICK_A_BRANCH
          : error
            ? getApiErrorMessage(error, 'Could not load this category.')
            : undefined
      }
      onRetry={scope === null ? undefined : () => void refetch()}
    />
  )
}
