/**
 * Shapes of POST /admin/role-page and POST /admin/permission-insupd: the permission
 * grid of one role, every active page with its actions.
 */

export type RolePageAction = {
  action_id: number
  action_code: string
  action_name: string
  /** The role has this action on the page. */
  is_assigned: boolean
  /** The caller may tick / untick it: a super admin always, others only their own. */
  can_change: boolean
}

export type RolePage = {
  page_id: number
  page_name: string
  page_icon: string | null
  module_id: number
  module_name: string
  sub_module_id: number | null
  sub_module_name: string | null
  actions: RolePageAction[]
}

export type RolePermissionGrid = {
  role_id: number
  business_id: number
  business_name: string
  role_code: string
  role_name: string
  /** Owner: has everything, and the API refuses to change it. */
  is_system: boolean
  is_active: boolean
  pages: RolePage[]
}

/** One page of the grid as saved: the actions ticked on it, possibly none. */
export type RolePagePermission = {
  page_id: number
  action_ids: number[]
}
