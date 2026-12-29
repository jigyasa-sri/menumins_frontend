import type { Role, RoleInput, RoleOption } from '@/api/roles.types'
import { INSUPD_ACTION, LIST_ACTION } from '@/lib/action-types'
import { api, type ApiMessageResponse, type ApiSuccessResponse } from '@/lib/api'

/** Reads: list, detail and dropdown, told apart by action_type. */
const LIST_URL = '/api/v1/admin/role'
/** Writes: insert, update and delete, told apart by action_type. */
const INSUPD_URL = '/api/v1/admin/role-insupd'

/**
 * `business_id` is the business selected in the header and goes with every call:
 * the API checks the caller's permission in exactly that business. 0 means
 * "All Businesses", which only a super admin may ask for.
 */

/** Every role of the business, newest state included (user counts, active flag). */
export async function getRoles(businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<Role[]>>(LIST_URL, {
    action_type: LIST_ACTION.LIST,
    business_id: businessId,
  })
  return data.data
}

/** One role. Throws 404 when the id is not a role of this business. */
export async function getRole(roleId: number, businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<Role>>(LIST_URL, {
    action_type: LIST_ACTION.DETAIL,
    role_id: roleId,
    business_id: businessId,
  })
  return data.data
}

/** role_id / role_name pairs, for pickers such as "role" on a user form. */
export async function getRoleOptions(businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<RoleOption[]>>(LIST_URL, {
    action_type: LIST_ACTION.DROPDOWN,
    business_id: businessId,
  })
  return data.data
}

/** Returns the new role's id. Throws 409 when the name is taken in that business. */
export async function createRole(input: RoleInput) {
  const { data } = await api.post<ApiSuccessResponse<{ role_id: number }>>(
    INSUPD_URL,
    {
      action_type: INSUPD_ACTION.INSERT,
      business_id: input.business_id,
      role_name: input.role_name,
      is_active: input.is_active,
    },
  )
  return data.data.role_id
}

export async function updateRole(roleId: number, input: RoleInput) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.UPDATE,
    role_id: roleId,
    business_id: input.business_id,
    role_name: input.role_name,
    is_active: input.is_active,
  })
  return data
}

/** Throws 409 when the role is still in use or is a system role. */
export async function deleteRole(roleId: number, businessId: number) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.DELETE,
    role_id: roleId,
    business_id: businessId,
  })
  return data
}
