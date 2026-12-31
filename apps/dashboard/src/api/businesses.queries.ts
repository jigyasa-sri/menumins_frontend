import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  closeBusiness,
  getBusiness,
  getBusinesses,
  registerBusiness,
  updateBusiness,
} from '@/api/businesses'
import type { BusinessInput, BusinessRegisterInput } from '@/api/businesses.types'
import { branchKeys } from '@/api/branches.queries'
import {
  selectIsSuperAdmin,
  useAuthStore,
  useSelectableBusinesses,
} from '@/store/auth.store'

export const businessKeys = {
  all: ['businesses'] as const,
  list: () => [...businessKeys.all, 'list'] as const,
  detail: (businessId: number) => [...businessKeys.all, 'detail', businessId] as const,
}

export function useBusinesses(enabled = true) {
  return useQuery({
    queryKey: businessKeys.list(),
    queryFn: getBusinesses,
    enabled,
  })
}

/** `businessId` is NaN / null while there is none, which disables the query. */
export function useBusiness(businessId: number | null) {
  return useQuery({
    queryKey: businessKeys.detail(businessId ?? 0),
    queryFn: () => getBusiness(businessId as number),
    enabled: businessId !== null && Number.isInteger(businessId) && businessId > 0,
  })
}

/**
 * A saved business can change the list, its detail and the header (its name), so
 * every business query goes, and the session details are reloaded.
 */
function useAfterBusinessWrite() {
  const queryClient = useQueryClient()
  const loadSession = useAuthStore((state) => state.loadSession)
  return async () => {
    await queryClient.invalidateQueries({ queryKey: businessKeys.all })
    // A new business brings a main branch with it
    await queryClient.invalidateQueries({ queryKey: branchKeys.all })
    void loadSession().catch(() => {
      // The header keeps the old name; the next load picks the new one up
    })
  }
}

export function useRegisterBusiness() {
  const after = useAfterBusinessWrite()
  return useMutation({
    mutationFn: (input: BusinessRegisterInput) => registerBusiness(input),
    onSuccess: after,
  })
}

export function useUpdateBusiness(businessId: number) {
  const after = useAfterBusinessWrite()
  return useMutation({
    mutationFn: ({
      input,
      asSuperAdmin,
      statusId,
    }: {
      input: BusinessInput
      asSuperAdmin: boolean
      statusId?: number
    }) => updateBusiness(businessId, input, { asSuperAdmin, statusId }),
    onSuccess: after,
  })
}

export function useCloseBusiness() {
  const after = useAfterBusinessWrite()
  return useMutation({
    mutationFn: (businessId: number) => closeBusiness(businessId),
    onSuccess: after,
  })
}

/**
 * The businesses a new record (a branch, a role ...) can be filed under, for a
 * create form's Business field. A super admin's session lists only "All
 * Businesses", so theirs come from the businesses list, closed ones left out (they
 * take no new records) unless it is `keepId`, the business already picked.
 */
export function useFilableBusinesses(keepId: number | null = null) {
  const isSuperAdmin = useAuthStore(selectIsSuperAdmin)
  const sessionBusinesses = useSelectableBusinesses()
  const all = useBusinesses(isSuperAdmin)

  const businesses = useMemo(
    () =>
      isSuperAdmin
        ? (all.data ?? [])
            .filter(
              (business) =>
                business.status_code !== 'CLOSED' || business.business_id === keepId,
            )
            .map(({ business_id, business_name }) => ({ business_id, business_name }))
        : sessionBusinesses,
    [isSuperAdmin, all.data, sessionBusinesses, keepId],
  )

  return {
    businesses,
    /** Only a super admin waits on the list; anyone else has theirs already. */
    isPending: isSuperAdmin && all.isPending,
    error: isSuperAdmin ? all.error : null,
    refetch: all.refetch,
  }
}
