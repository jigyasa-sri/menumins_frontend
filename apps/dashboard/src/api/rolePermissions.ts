import type {
  RolePagePermission,
  RolePermissionGrid,
} from '@/api/rolePermissions.types'
import { api, type ApiSuccessResponse } from '@/lib/api'

/** The permission grid of a role in its business. Throws 404 for another business's role. */
export async function getRolePermissions(roleId: number, businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<RolePermissionGrid>>(
    '/api/v1/admin/role-page',
    { role_id: roleId, business_id: businessId },
  )
  return data.data
}

/**
 * Saves the whole grid. Whatever the caller may change and is not ticked is taken
 * away; what they may not change is kept as it is. Resolves to the permission count.
 */
export async function saveRolePermissions(
  roleId: number,
  businessId: number,
  pages: RolePagePermission[],
) {
  const { data } = await api.post<ApiSuccessResponse<{ permission_count: number }>>(
    '/api/v1/admin/permission-insupd',
    { role_id: roleId, business_id: businessId, pages },
  )
  return data.data
}
