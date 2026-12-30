import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createUser,
  getUser,
  getUserOptions,
  getUsers,
  removeUser,
  updateUser,
} from '@/api/users'
import type { UserInput } from '@/api/users.types'
import { selectBusinessId, useAuthStore } from '@/store/auth.store'

/**
 * Keyed by business as well as id: switching the business in the header is a
 * different set of members, not a stale copy of the same one.
 */
export const userKeys = {
  all: ['users'] as const,
  list: (businessId: number | null) => [...userKeys.all, 'list', businessId] as const,
  detail: (userId: number, businessId: number | null) =>
    [...userKeys.all, 'detail', userId, businessId] as const,
  options: (businessId: number | null) =>
    [...userKeys.all, 'options', businessId] as const,
}

/** business_id 0 = All Businesses, which the users screens cannot work in. */
export const ALL_BUSINESSES = 0

/** The business the users screens work in; null until the session has one. */
export function useUserBusinessId() {
  return useAuthStore(selectBusinessId)
}

/** Whether a real business is selected, i.e. these screens have something to show. */
function isScoped(businessId: number | null): businessId is number {
  return businessId !== null && businessId !== ALL_BUSINESSES
}

export function useUsers() {
  const businessId = useUserBusinessId()

  return useQuery({
    queryKey: userKeys.list(businessId),
    queryFn: () => getUsers(businessId as number),
    enabled: isScoped(businessId),
  })
}

/** `userId` is NaN while the route parameter is not a number, which disables the query. */
export function useUser(userId: number) {
  const businessId = useUserBusinessId()

  return useQuery({
    queryKey: userKeys.detail(userId, businessId),
    queryFn: () => getUser(userId, businessId as number),
    enabled: isScoped(businessId) && Number.isInteger(userId),
  })
}

export function useUserOptions() {
  const businessId = useUserBusinessId()

  return useQuery({
    queryKey: userKeys.options(businessId),
    queryFn: () => getUserOptions(businessId as number),
    enabled: isScoped(businessId),
  })
}

/**
 * Writes drop every cached users query rather than patching one: a saved member can
 * change the list, their own detail and any dropdown at once.
 */
function useInvalidateUsers() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: userKeys.all })
}

/** Resolves to the new member, saying whether the account and its email are new. */
export function useCreateUser() {
  const invalidate = useInvalidateUsers()

  return useMutation({
    mutationFn: (input: UserInput) => createUser(input),
    onSuccess: invalidate,
  })
}

export function useUpdateUser(userId: number) {
  const invalidate = useInvalidateUsers()

  return useMutation({
    mutationFn: (input: UserInput) => updateUser(userId, input),
    onSuccess: invalidate,
  })
}

export function useRemoveUser() {
  const invalidate = useInvalidateUsers()

  return useMutation({
    mutationFn: ({ userId, businessId }: { userId: number; businessId: number }) =>
      removeUser(userId, businessId),
    onSuccess: invalidate,
  })
}
