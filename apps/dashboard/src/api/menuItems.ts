import type { MenuScope } from '@/api/menuCategories.types'
import type { ItemOrder, MenuItem, MenuItemInput } from '@/api/menuItems.types'
import { INSUPD_ACTION, LIST_ACTION } from '@/lib/action-types'
import { api, type ApiMessageResponse, type ApiSuccessResponse } from '@/lib/api'

/** Reads: list and detail, told apart by action_type. */
const LIST_URL = '/api/v1/menu/items'
/** Writes: insert, update and delete, told apart by action_type. */
const INSUPD_URL = '/api/v1/menu/items-insupd'
const AVAILABILITY_URL = '/api/v1/menu/items-availability'
const REORDER_URL = '/api/v1/menu/items-reorder'

/** The API's largest page. A branch has at most 1000 items, so two calls at most. */
const PAGE_LIMIT = 500

const scopeBody = (scope: MenuScope) => ({
  business_id: scope.businessId,
  branch_id: scope.branchId,
})

/**
 * Every item of the branch, sorted by category order, then item order, then name.
 * The screen filters and searches what it holds, like the other lists.
 */
export async function getItems(scope: MenuScope) {
  const items: MenuItem[] = []
  for (;;) {
    const { data } = await api.post<ApiSuccessResponse<MenuItem[]>>(LIST_URL, {
      action_type: LIST_ACTION.LIST,
      ...scopeBody(scope),
      limit: PAGE_LIMIT,
      offset: items.length,
    })
    items.push(...data.data)
    const total = data.total_count ?? items.length
    if (data.data.length === 0 || items.length >= total) return items
  }
}

/** One item. Throws 404 when it is not an item of this branch. */
export async function getItem(scope: MenuScope, itemId: number) {
  const { data } = await api.post<ApiSuccessResponse<MenuItem>>(LIST_URL, {
    action_type: LIST_ACTION.DETAIL,
    ...scopeBody(scope),
    item_id: itemId,
  })
  return data.data
}

/** Fields sent on insert and update; a blank display_order is left out. */
const itemBody = (input: MenuItemInput) => ({
  category_id: input.category_id,
  item_name: input.item_name,
  description: input.description,
  price: input.price,
  food_type: input.food_type,
  image_url: input.image_url,
  ...(input.display_order === null ? {} : { display_order: input.display_order }),
  is_available: input.is_available,
  is_active: input.is_active,
})

/** Resolves to the new item's id. Throws 409 for a name the branch already has. */
export async function createItem(scope: MenuScope, input: MenuItemInput) {
  const { data } = await api.post<ApiSuccessResponse<{ item_id: number }>>(INSUPD_URL, {
    action_type: INSUPD_ACTION.INSERT,
    ...scopeBody(scope),
    ...itemBody(input),
  })
  return data.data.item_id
}

export async function updateItem(scope: MenuScope, itemId: number, input: MenuItemInput) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.UPDATE,
    ...scopeBody(scope),
    item_id: itemId,
    ...itemBody(input),
  })
  return data
}

export async function deleteItem(scope: MenuScope, itemId: number) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.DELETE,
    ...scopeBody(scope),
    item_id: itemId,
  })
  return data
}

/** In stock / out of stock for several items at once. All or nothing. */
export async function setItemsAvailability(
  scope: MenuScope,
  itemIds: number[],
  isAvailable: boolean,
) {
  const { data } = await api.post<ApiSuccessResponse<{ updated_count: number }>>(
    AVAILABILITY_URL,
    { ...scopeBody(scope), item_ids: itemIds, is_available: isAvailable },
  )
  return data.data.updated_count
}

/** Saves the new order of the items sent (within their categories). All or nothing. */
export async function reorderItems(scope: MenuScope, items: ItemOrder[]) {
  const { data } = await api.post<ApiSuccessResponse<{ updated_count: number }>>(
    REORDER_URL,
    { ...scopeBody(scope), items },
  )
  return data.data.updated_count
}
