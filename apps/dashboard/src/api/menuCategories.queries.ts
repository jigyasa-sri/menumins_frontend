import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCategory,
  deleteCategory,
  getCategory,
  getCategoryOptions,
  getCategories,
  reorderCategories,
  updateCategory,
} from '@/api/menuCategories'
import type {
  CategoryOrder,
  MenuCategoryInput,
  MenuScope,
} from '@/api/menuCategories.types'
import { selectBranchId, selectBusinessId, useAuthStore } from '@/store/auth.store'

/** business_id / branch_id 0: "All Businesses" / "All Branches", no menu of their own. */
const ALL_ID = 0

/**
 * Keyed by business and branch: switching either in the header is another menu,
 * not a stale copy of the same one.
 */
export const categoryKeys = {
  all: ['menu-categories'] as const,
  list: (scope: MenuScope | null) =>
    [...categoryKeys.all, 'list', scope?.businessId, scope?.branchId] as const,
  detail: (scope: MenuScope | null, categoryId: number) =>
    [...categoryKeys.all, 'detail', scope?.businessId, scope?.branchId, categoryId] as const,
  options: (scope: MenuScope | null) =>
    [...categoryKeys.all, 'options', scope?.businessId, scope?.branchId] as const,
}

/**
 * The business and branch picked in the header, or null while either is missing or
 * is "All": a menu always belongs to one branch.
 */
export function useMenuScope(): MenuScope | null {
  const businessId = useAuthStore(selectBusinessId)
  const branchId = useAuthStore(selectBranchId)
  if (!businessId || businessId === ALL_ID || !branchId || branchId === ALL_ID) {
    return null
  }
  return { businessId, branchId }
}

/** Shown instead of a menu screen while no single branch is picked. */
export const PICK_A_BRANCH =
  'Select a business and a branch in the header to see its menu.'

export function useCategories() {
  const scope = useMenuScope()
  return useQuery({
    queryKey: categoryKeys.list(scope),
    queryFn: () => getCategories(scope as MenuScope),
    enabled: scope !== null,
  })
}

/** `categoryId` is NaN while the route parameter is not a number, which disables it. */
export function useCategory(categoryId: number) {
  const scope = useMenuScope()
  return useQuery({
    queryKey: categoryKeys.detail(scope, categoryId),
    queryFn: () => getCategory(scope as MenuScope, categoryId),
    enabled: scope !== null && Number.isInteger(categoryId),
  })
}

export function useCategoryOptions() {
  const scope = useMenuScope()
  return useQuery({
    queryKey: categoryKeys.options(scope),
    queryFn: () => getCategoryOptions(scope as MenuScope),
    enabled: scope !== null,
  })
}

/**
 * A write can change the list, a detail and the pickers at once, so all of them go;
 * and the items, which show their category's name, status and order.
 */
function useInvalidateCategories() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
      // Literal rather than itemKeys, which would import this file back
      queryClient.invalidateQueries({ queryKey: ['menu-items'] }),
    ])
}

/** Writes need the scope; the screens only offer them once there is one. */
function requireScope(scope: MenuScope | null): MenuScope {
  if (!scope) throw new Error(PICK_A_BRANCH)
  return scope
}

/** Resolves to the new category's id. */
export function useCreateCategory() {
  const scope = useMenuScope()
  const invalidate = useInvalidateCategories()
  return useMutation({
    mutationFn: (input: MenuCategoryInput) => createCategory(requireScope(scope), input),
    onSuccess: invalidate,
  })
}

export function useUpdateCategory(categoryId: number) {
  const scope = useMenuScope()
  const invalidate = useInvalidateCategories()
  return useMutation({
    mutationFn: (input: MenuCategoryInput) =>
      updateCategory(requireScope(scope), categoryId, input),
    onSuccess: invalidate,
  })
}

export function useDeleteCategory() {
  const scope = useMenuScope()
  const invalidate = useInvalidateCategories()
  return useMutation({
    mutationFn: (categoryId: number) => deleteCategory(requireScope(scope), categoryId),
    onSuccess: invalidate,
  })
}

/** Resolves to how many categories got a new order. */
export function useReorderCategories() {
  const scope = useMenuScope()
  const invalidate = useInvalidateCategories()
  return useMutation({
    mutationFn: (items: CategoryOrder[]) => reorderCategories(requireScope(scope), items),
    onSuccess: invalidate,
  })
}
