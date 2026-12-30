import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createRole,
  deleteRole,
  getRole,
  getRoleOptions,
  getRoles,
  updateRole,
} from '@/api/roles'
import type { RoleInput } from '@/api/roles.types'
import { selectBusinessId, useAuthStore } from '@/store/auth.store'

/**
 * Keyed by business as well as id: switching the business in the header is a
 * different set of roles, not a stale copy of the same one.
 */
export const roleKeys = {
  all: ['roles'] as const,
  list: (businessId: number | null) => [...roleKeys.all, 'list', businessId] as const,
  detail: (roleId: number, businessId: number | null) =>
    [...roleKeys.all, 'detail', roleId, businessId] as const,
  options: (businessId: number | null) =>
    [...roleKeys.all, 'options', businessId] as const,
}

/** The business the roles screens work in; null until the session has one. */
export function useRoleBusinessId() {
  return useAuthStore(selectBusinessId)
}

export function useRoles() {
  const businessId = useRoleBusinessId()

  return useQuery({
    queryKey: roleKeys.list(businessId),
    queryFn: () => getRoles(businessId as number),
    enabled: businessId !== null,
  })
}

/** `roleId` is NaN while the route parameter is not a number, which disables the query. */
export function useRole(roleId: number) {
  const businessId = useRoleBusinessId()

  return useQuery({
    queryKey: roleKeys.detail(roleId, businessId),
    queryFn: () => getRole(roleId, businessId as number),
    enabled: businessId !== null && Number.isInteger(roleId),
  })
}

export function useRoleOptions() {
  const businessId = useRoleBusinessId()

  return useQuery({
    queryKey: roleKeys.options(businessId),
    queryFn: () => getRoleOptions(businessId as number),
    enabled: businessId !== null,
  })
}

/**
 * Writes drop every cached roles query rather than patching one: a saved role can
 * change the list, its own detail and any dropdown at once.
 */
function useInvalidateRoles() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: roleKeys.all })
}

/** Resolves to the new role's id. */
export function useCreateRole() {
  const invalidate = useInvalidateRoles()

  return useMutation({
    mutationFn: (input: RoleInput) => createRole(input),
    onSuccess: invalidate,
  })
}

export function useUpdateRole(roleId: number) {
  const invalidate = useInvalidateRoles()

  return useMutation({
    mutationFn: (input: RoleInput) => updateRole(roleId, input),
    onSuccess: invalidate,
  })
}

export function useDeleteRole() {
  const invalidate = useInvalidateRoles()

  return useMutation({
    mutationFn: ({ roleId, businessId }: { roleId: number; businessId: number }) =>
      deleteRole(roleId, businessId),
    onSuccess: invalidate,
  })
}
