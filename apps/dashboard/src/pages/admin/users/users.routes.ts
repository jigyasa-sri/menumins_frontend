import type { BackLink } from '@/components/common/PageHeader'

/**
 * The list URL is pages.page_url as the permissions API sends it, because that is
 * what the sidebar links to: change it here and the router, the sidebar link and
 * every link between the four screens stay in step.
 */
export const USERS_PATH = '/UserManagement/Users'
export const USER_CREATE_PATH = `${USERS_PATH}/create`

export const userPath = (userId: number) => `${USERS_PATH}/${userId}`
export const userEditPath = (userId: number) => `${USERS_PATH}/${userId}/edit`

/** Patterns for the router; the helpers above build the links themselves. */
export const USER_ROUTES = {
  list: USERS_PATH,
  create: USER_CREATE_PATH,
  show: `${USERS_PATH}/:userId`,
  edit: `${USERS_PATH}/:userId/edit`,
} as const

export const BACK_TO_USERS: BackLink = { to: USERS_PATH, label: 'Back to users' }

/**
 * Shown instead of the screen while the header is on "All Businesses": a user is a
 * member of one business, so there is nothing to list, add or edit without one.
 */
export const PICK_A_BUSINESS =
  'Users belong to one business. Pick a business in the header to manage its users.'
