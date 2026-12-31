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
import { useAuthStore } from '@/store/auth.store'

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
