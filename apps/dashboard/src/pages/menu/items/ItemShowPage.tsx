import { useParams } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { PICK_A_BRANCH, useMenuScope } from '@/api/menuCategories.queries'
import { useItem } from '@/api/menuItems.queries'
import { Badge } from '@/components/common/Badge'
import { ButtonLink } from '@/components/common/Button'
import { NoAccess } from '@/components/common/NoAccess'
import { DetailLayout, type DetailItem } from '@/components/detail/DetailLayout'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE, formatDateTime } from '@/lib/format'
import { usePagePermission } from '@/store/auth.store'
import { BACK_TO_ITEMS, itemEditPath } from '@/pages/menu/items/items.routes'
import { FoodTypeMark, ItemImage } from '@/pages/menu/items/itemDisplay'
import { formatPrice } from '@/pages/menu/items/itemFormat'

export function ItemShowPage() {
  const { itemId: itemIdParam } = useParams()
  const itemId = Number(itemIdParam)
  const { canView, can } = usePagePermission('MENU_ITEMS')
  const scope = useMenuScope()
  const { data: item, isPending, error, refetch } = useItem(itemId)

  if (!canView) return <NoAccess what="the menu items page" />

  const details: DetailItem[] = item
    ? [
        {
          label: 'Picture',
          value: (
            <ItemImage url={item.image_url} name={item.item_name} className="size-28" />
          ),
          wide: true,
        },
        { label: 'Item name', value: item.item_name },
        {
          label: 'Category',
          value: (
            <span className="inline-flex flex-wrap items-center gap-2">
              {item.category_name}
              {!item.category_is_active && (
                <Badge variant="warning">Category inactive: not on the menu</Badge>
              )}
            </span>
          ),
        },
        { label: 'Price', value: formatPrice(item.price, item.currency_code) },
        { label: 'Food type', value: <FoodTypeMark type={item.food_type} withLabel /> },
        {
          label: 'Stock',
          value: (
            <Badge variant={item.is_available ? 'success' : 'destructive'}>
              {item.is_available ? 'In stock' : 'Out of stock'}
            </Badge>
          ),
        },
        {
          label: 'Status',
          value: (
            <Badge variant={item.is_active ? 'success' : 'neutral'}>
              {item.is_active ? 'Active' : 'Inactive'}
            </Badge>
          ),
        },
        { label: 'Display order', value: item.display_order },
        { label: 'Branch', value: item.branch_name },
        { label: 'Created', value: formatDateTime(item.created_on) },
        {
          label: 'Last modified',
          value: item.modify_on ? formatDateTime(item.modify_on) : EMPTY_VALUE,
        },
        { label: 'Description', value: item.description ?? EMPTY_VALUE, wide: true },
      ]
    : []

  return (
    <DetailLayout
      title={item?.item_name ?? 'Item'}
      description={item ? `${item.category_name} · ${item.branch_name}` : undefined}
      backTo={BACK_TO_ITEMS}
      actions={
        item &&
        can('UPDATE') && (
          <ButtonLink to={itemEditPath(item.item_id)} variant="secondary">
            <Pencil className="size-4" aria-hidden="true" />
            Edit item
          </ButtonLink>
        )
      }
      items={details}
      isLoading={scope !== null && isPending}
      error={
        scope === null
          ? PICK_A_BRANCH
          : error
            ? getApiErrorMessage(error, 'Could not load this item.')
            : undefined
      }
      onRetry={scope === null ? undefined : () => void refetch()}
    />
  )
}
