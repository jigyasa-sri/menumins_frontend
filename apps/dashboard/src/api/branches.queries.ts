import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createBranch,
  deleteBranch,
  getBranch,
  getBranchOptions,
  getBranches,
  updateBranch,
} from '@/api/branches'
import type { BranchInput } from '@/api/branches.types'
import { selectBusinessId, useAuthStore } from '@/store/auth.store'

/**
 * Keyed by business as well as id: switching the business in the header is a
 * different set of branches, not a stale copy of the same one.
 */
export const branchKeys = {
  all: ['branches'] as const,
  list: (businessId: number | null) => [...branchKeys.all, 'list', businessId] as const,
  detail: (branchId: number, businessId: number | null) =>
    [...branchKeys.all, 'detail', branchId, businessId] as const,
  options: (businessId: number | null) =>
    [...branchKeys.all, 'options', businessId] as const,
}

/** The business the branch screens work in; null until the session has one. */
export function useBranchBusinessId() {
  return useAuthStore(selectBusinessId)
}

export function useBranches() {
  const businessId = useBranchBusinessId()

  return useQuery({
    queryKey: branchKeys.list(businessId),
    queryFn: () => getBranches(businessId as number),
    enabled: businessId !== null,
  })
}

/** `branchId` is NaN while the route parameter is not a number, which disables the query. */
export function useBranch(branchId: number) {
  const businessId = useBranchBusinessId()

  return useQuery({
    queryKey: branchKeys.detail(branchId, businessId),
    queryFn: () => getBranch(branchId, businessId as number),
    enabled: businessId !== null && Number.isInteger(branchId),
  })
}

/** Branches of the business in the header, for the pickers that need them. */
export function useBranchOptions(enabled = true) {
  const businessId = useBranchBusinessId()

  return useQuery({
    queryKey: branchKeys.options(businessId),
    queryFn: () => getBranchOptions(businessId as number),
    enabled: enabled && businessId !== null,
  })
}

/**
 * Writes drop every cached branches query rather than patching one: a saved branch
 * can change the list, its own detail and any dropdown at once.
 */
function useInvalidateBranches() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: branchKeys.all })
}

/** Resolves to the new branch's id. */
export function useCreateBranch() {
  const invalidate = useInvalidateBranches()

  return useMutation({
    mutationFn: (input: BranchInput) => createBranch(input),
    onSuccess: invalidate,
  })
}

export function useUpdateBranch(branchId: number) {
  const invalidate = useInvalidateBranches()

  return useMutation({
    mutationFn: (input: BranchInput) => updateBranch(branchId, input),
    onSuccess: invalidate,
  })
}

export function useDeleteBranch() {
  const invalidate = useInvalidateBranches()

  return useMutation({
    mutationFn: ({
      branchId,
      businessId,
    }: {
      branchId: number
      businessId: number
    }) => deleteBranch(branchId, businessId),
    onSuccess: invalidate,
  })
}
