import type {
  CategoryOrder,
  MenuCategory,
  MenuCategoryInput,
  MenuCategoryOption,
  MenuScope,
} from '@/api/menuCategories.types'
import { INSUPD_ACTION, LIST_ACTION } from '@/lib/action-types'
import { api, type ApiMessageResponse, type ApiSuccessResponse } from '@/lib/api'

/** Reads: list, detail and dropdown, told apart by action_type. */
const LIST_URL = '/api/v1/menu/categories'
/** Writes: insert, update and delete, told apart by action_type. */
const INSUPD_URL = '/api/v1/menu/categories-insupd'
const REORDER_URL = '/api/v1/menu/categories-reorder'

/**
 * A branch has at most 200 categories (MENU_CATEGORY_LIMIT), so one page of the
 * API's largest size holds them all; the screen sorts and searches what it holds.
 */
const PAGE_LIMIT = 500

const scopeBody = (scope: MenuScope) => ({
  business_id: scope.businessId,
  branch_id: scope.branchId,
})

/** Every category of the branch, sorted by display order, then name. */
export async function getCategories(scope: MenuScope) {
  const { data } = await api.post<ApiSuccessResponse<MenuCategory[]>>(LIST_URL, {
    action_type: LIST_ACTION.LIST,
    ...scopeBody(scope),
    limit: PAGE_LIMIT,
    offset: 0,
  })
  return data.data
}

/** One category. Throws 404 when it is not a category of this branch. */
export async function getCategory(scope: MenuScope, categoryId: number) {
  const { data } = await api.post<ApiSuccessResponse<MenuCategory>>(LIST_URL, {
    action_type: LIST_ACTION.DETAIL,
    ...scopeBody(scope),
    category_id: categoryId,
  })
  return data.data
}

/** Active categories for pickers; needs no page permission. */
export async function getCategoryOptions(scope: MenuScope) {
  const { data } = await api.post<ApiSuccessResponse<MenuCategoryOption[]>>(LIST_URL, {
    action_type: LIST_ACTION.DROPDOWN,
    ...scopeBody(scope),
  })
  return data.data
}

/**
 * Resolves to the new category's id. A blank display_order is left out, so the API
 * puts the category last. Throws 409 for a name the branch already has.
 */
export async function createCategory(scope: MenuScope, input: MenuCategoryInput) {
  const { data } = await api.post<ApiSuccessResponse<{ category_id: number }>>(
    INSUPD_URL,
    {
      action_type: INSUPD_ACTION.INSERT,
      ...scopeBody(scope),
      category_name: input.category_name,
      description: input.description,
      ...(input.display_order === null ? {} : { display_order: input.display_order }),
      is_active: input.is_active,
    },
  )
  return data.data.category_id
}

/** "" clears the description; a blank display_order keeps the stored one. */
export async function updateCategory(
  scope: MenuScope,
  categoryId: number,
  input: MenuCategoryInput,
) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.UPDATE,
    ...scopeBody(scope),
    category_id: categoryId,
    category_name: input.category_name,
    description: input.description,
    ...(input.display_order === null ? {} : { display_order: input.display_order }),
    is_active: input.is_active,
  })
  return data
}

/** Throws 409 while the category still has items. */
export async function deleteCategory(scope: MenuScope, categoryId: number) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.DELETE,
    ...scopeBody(scope),
    category_id: categoryId,
  })
  return data
}

/** Saves the new order of the categories sent; the rest are left alone. All or nothing. */
export async function reorderCategories(scope: MenuScope, items: CategoryOrder[]) {
  const { data } = await api.post<ApiSuccessResponse<{ updated_count: number }>>(
    REORDER_URL,
    { ...scopeBody(scope), items },
  )
  return data.data.updated_count
}
