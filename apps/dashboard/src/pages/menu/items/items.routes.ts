import type { BackLink } from '@/components/common/PageHeader'

/** pages.page_url as the permissions API sends it, so the sidebar link matches. */
export const ITEMS_PATH = '/Menu/Items'
export const ITEM_CREATE_PATH = `${ITEMS_PATH}/create`
export const ITEM_REORDER_PATH = `${ITEMS_PATH}/reorder`

/** ?category= preselects the category filter (list, reorder) or the category (add). */
export const CATEGORY_PARAM = 'category'

const withCategory = (path: string, categoryId?: number | null) =>
  categoryId ? `${path}?${CATEGORY_PARAM}=${categoryId}` : path

export const itemsPath = (categoryId?: number | null) => withCategory(ITEMS_PATH, categoryId)
export const itemCreatePath = (categoryId?: number | null) =>
  withCategory(ITEM_CREATE_PATH, categoryId)
export const itemReorderPath = (categoryId?: number | null) =>
  withCategory(ITEM_REORDER_PATH, categoryId)

export const itemPath = (itemId: number) => `${ITEMS_PATH}/${itemId}`
export const itemEditPath = (itemId: number) => `${ITEMS_PATH}/${itemId}/edit`

/** Patterns for the router; the helpers above build the links themselves. */
export const ITEM_ROUTES = {
  list: ITEMS_PATH,
  create: ITEM_CREATE_PATH,
  reorder: ITEM_REORDER_PATH,
  show: `${ITEMS_PATH}/:itemId`,
  edit: `${ITEMS_PATH}/:itemId/edit`,
} as const

export const BACK_TO_ITEMS: BackLink = {
  to: ITEMS_PATH,
  label: 'Back to items',
}

/** A positive whole number from ?category=, else null. */
export function parseCategoryParam(value: string | null) {
  if (!value || !/^\d+$/.test(value)) return null
  const id = Number(value)
  return id > 0 ? id : null
}
