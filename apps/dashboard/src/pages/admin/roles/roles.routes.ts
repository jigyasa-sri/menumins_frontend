import type { BackLink } from '@/components/common/PageHeader'

/**
 * The list URL is pages.page_url as the permissions API sends it, because that is
 * what the sidebar links to: change it here and the router, the sidebar link and
 * every link between the four screens stay in step.
 */
export const ROLES_PATH = '/UserManagement/Roles'
export const ROLE_CREATE_PATH = `${ROLES_PATH}/create`

export const rolePath = (roleId: number) => `${ROLES_PATH}/${roleId}`
export const roleEditPath = (roleId: number) => `${ROLES_PATH}/${roleId}/edit`
export const rolePermissionsPath = (roleId: number) =>
  `${ROLES_PATH}/${roleId}/permissions`

/** Patterns for the router; the helpers above build the links themselves. */
export const ROLE_ROUTES = {
  list: ROLES_PATH,
  create: ROLE_CREATE_PATH,
  show: `${ROLES_PATH}/:roleId`,
  edit: `${ROLES_PATH}/:roleId/edit`,
  permissions: `${ROLES_PATH}/:roleId/permissions`,
} as const

export const BACK_TO_ROLES: BackLink = { to: ROLES_PATH, label: 'Back to roles' }
