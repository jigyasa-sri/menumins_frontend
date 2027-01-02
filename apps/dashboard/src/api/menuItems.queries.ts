import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createItem,
  deleteItem,
  getItem,
  getItems,
  reorderItems,
  setItemsAvailability,
  updateItem,
} from '@/api/menuItems'
import type { MenuScope } from '@/api/menuCategories.types'
import type { ItemOrder, MenuItem, MenuItemInput } from '@/api/menuItems.types'
import { PICK_A_BRANCH, useMenuScope } from '@/api/menuCategories.queries'

/** Keyed by business and branch, like the categories: another branch, another menu. */
export const itemKeys = {
  all: ['menu-items'] as const,
  list: (scope: MenuScope | null) =>
    [...itemKeys.all, 'list', scope?.businessId, scope?.branchId] as const,
  detail: (scope: MenuScope | null, itemId: number) =>
    [...itemKeys.all, 'detail', scope?.businessId, scope?.branchId, itemId] as const,
}

export function useItems() {
  const scope = useMenuScope()
  return useQuery({
    queryKey: itemKeys.list(scope),
    queryFn: () => getItems(scope as MenuScope),
    enabled: scope !== null,
  })
}

/** `itemId` is NaN while the route parameter is not a number, which disables it. */
export function useItem(itemId: number) {
  const scope = useMenuScope()
  return useQuery({
    queryKey: itemKeys.detail(scope, itemId),
    queryFn: () => getItem(scope as MenuScope, itemId),
    enabled: scope !== null && Number.isInteger(itemId),
  })
}

function useInvalidateItems() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: itemKeys.all })
}

function requireScope(scope: MenuScope | null): MenuScope {
  if (!scope) throw new Error(PICK_A_BRANCH)
  return scope
}

/** Resolves to the new item's id. */
export function useCreateItem() {
  const scope = useMenuScope()
  const invalidate = useInvalidateItems()
  return useMutation({
    mutationFn: (input: MenuItemInput) => createItem(requireScope(scope), input),
    onSuccess: invalidate,
  })
}

export function useUpdateItem(itemId: number) {
  const scope = useMenuScope()
  const invalidate = useInvalidateItems()
  return useMutation({
    mutationFn: (input: MenuItemInput) => updateItem(requireScope(scope), itemId, input),
    onSuccess: invalidate,
  })
}

export function useDeleteItem() {
  const scope = useMenuScope()
  const invalidate = useInvalidateItems()
  return useMutation({
    mutationFn: (itemId: number) => deleteItem(requireScope(scope), itemId),
    onSuccess: invalidate,
  })
}

/**
 * In stock / out of stock. The list shows the change at once (a kitchen flips these
 * in a rush) and goes back if the save fails; either way it is refetched after.
 */
export function useSetItemsAvailability() {
  const scope = useMenuScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemIds, isAvailable }: { itemIds: number[]; isAvailable: boolean }) =>
      setItemsAvailability(requireScope(scope), itemIds, isAvailable),
    onMutate: async ({ itemIds, isAvailable }) => {
      const key = itemKeys.list(scope)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<MenuItem[]>(key)
      const ids = new Set(itemIds)
      queryClient.setQueryData<MenuItem[]>(key, (items) =>
        items?.map((item) =>
          ids.has(item.item_id) ? { ...item, is_available: isAvailable } : item,
        ),
      )
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(itemKeys.list(scope), context.previous)
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  })
}

/** Resolves to how many items got a new order. */
export function useReorderItems() {
  const scope = useMenuScope()
  const invalidate = useInvalidateItems()
  return useMutation({
    mutationFn: (items: ItemOrder[]) => reorderItems(requireScope(scope), items),
    onSuccess: invalidate,
  })
}
