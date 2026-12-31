import type { BackLink } from '@/components/common/PageHeader'

/** pages.page_url as the permissions API sends it, so the sidebar link matches. */
export const CATEGORIES_PATH = '/Menu/Categories'
export const CATEGORY_CREATE_PATH = `${CATEGORIES_PATH}/create`
export const CATEGORY_REORDER_PATH = `${CATEGORIES_PATH}/reorder`

export const categoryPath = (categoryId: number) => `${CATEGORIES_PATH}/${categoryId}`
export const categoryEditPath = (categoryId: number) =>
  `${CATEGORIES_PATH}/${categoryId}/edit`

/** Patterns for the router; the helpers above build the links themselves. */
export const CATEGORY_ROUTES = {
  list: CATEGORIES_PATH,
  create: CATEGORY_CREATE_PATH,
  reorder: CATEGORY_REORDER_PATH,
  show: `${CATEGORIES_PATH}/:categoryId`,
  edit: `${CATEGORIES_PATH}/:categoryId/edit`,
} as const

export const BACK_TO_CATEGORIES: BackLink = {
  to: CATEGORIES_PATH,
  label: 'Back to categories',
}
