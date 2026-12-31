import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRolePermissions, saveRolePermissions } from '@/api/rolePermissions'
import type { RolePagePermission } from '@/api/rolePermissions.types'
import { roleKeys } from '@/api/roles.queries'

const rolePermissionKeys = {
  grid: (roleId: number, businessId: number | null) =>
    [...roleKeys.all, 'permissions', roleId, businessId] as const,
}

/** Off until the role's business is known (it comes from the role itself). */
export function useRolePermissions(roleId: number, businessId: number | null) {
  return useQuery({
    queryKey: rolePermissionKeys.grid(roleId, businessId),
    queryFn: () => getRolePermissions(roleId, businessId as number),
    enabled: Number.isInteger(roleId) && businessId !== null && businessId > 0,
  })
}

export function useSaveRolePermissions(roleId: number, businessId: number | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (pages: RolePagePermission[]) =>
      saveRolePermissions(roleId, businessId as number, pages),
    // The grid, and the role's own detail (modified on), are stale now
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roleKeys.all }),
  })
}
