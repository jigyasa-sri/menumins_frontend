import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  PICK_A_BRANCH,
  useCategoryOptions,
  useMenuScope,
} from '@/api/menuCategories.queries'
import { useDeleteItem, useItem, useUpdateItem } from '@/api/menuItems.queries'
import type { MenuItemInput } from '@/api/menuItems.types'
import { Button } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { ReadOnlyField } from '@/components/form/fields'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { ItemForm } from '@/pages/menu/items/ItemForm'
import { categoryPickerOptions } from '@/pages/menu/items/itemCategories'
import { BACK_TO_ITEMS, ITEMS_PATH } from '@/pages/menu/items/items.routes'

export function ItemEditPage() {
  const { itemId: itemIdParam } = useParams()
  const itemId = Number(itemIdParam)
  const { canView, can } = usePagePermission('MENU_ITEMS')
  const scope = useMenuScope()
  const { data: item, isPending, error, refetch } = useItem(itemId)
  const categories = useCategoryOptions()
  const updateItem = useUpdateItem(itemId)
  const deleteItem = useDeleteItem()
  const navigate = useNavigate()

  const [confirmingDelete, setConfirmingDelete] = useState(false)

  async function handleSubmit(input: MenuItemInput) {
    // Moved to another category with its old position untouched: let it go last
    // there, rather than carry a number that meant something in the old one
    const moved =
      item &&
      input.category_id !== item.category_id &&
      input.display_order === item.display_order
    try {
      await updateItem.mutateAsync(moved ? { ...input, display_order: null } : input)
      toast.success(`${input.item_name} updated`)
      navigate(ITEMS_PATH)
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  async function handleDelete() {
    if (!item) return
    try {
      await deleteItem.mutateAsync(item.item_id)
      toast.success(`${item.item_name} deleted`)
      navigate(ITEMS_PATH, { replace: true })
    } catch (err) {
      setConfirmingDelete(false)
      toast.error(getApiErrorMessage(err, 'Could not delete this item.'))
    }
  }

  if (!canView || !can('UPDATE')) return <NoAccess what="editing menu items" />

  // Nothing to prefill yet, so the shell stands in for the fields
  if (scope === null || isPending || error || !item) {
    return (
      <FormLayout
        title="Edit item"
        backTo={BACK_TO_ITEMS}
        cancelTo={ITEMS_PATH}
        isLoading={scope !== null && isPending}
        loadError={
          scope === null
            ? PICK_A_BRANCH
            : error
              ? getApiErrorMessage(error, 'Could not load this item.')
              : undefined
        }
        onRetry={scope === null ? undefined : () => void refetch()}
        submitDisabled
        onSubmit={(event) => event.preventDefault()}
      >
        {null}
      </FormLayout>
    )
  }

  return (
    <>
      <ItemForm
        key={item.item_id}
        mode="edit"
        defaultValues={{
          category_id: item.category_id,
          item_name: item.item_name,
          price: String(item.price),
          food_type: item.food_type,
          image_url: item.image_url ?? '',
          display_order: String(item.display_order),
          is_available: item.is_available,
          is_active: item.is_active,
          description: item.description ?? '',
        }}
        categoryOptions={categoryPickerOptions(categories.data ?? [], item)}
        optionsError={
          categories.error
            ? getApiErrorMessage(categories.error, 'Could not load the categories.')
            : undefined
        }
        isSubmitting={updateItem.isPending}
        error={
          updateItem.error
            ? getApiErrorMessage(updateItem.error, 'Could not save this item.')
            : ''
        }
        onSubmit={(input) => void handleSubmit(input)}
        details={<ReadOnlyField label="Branch" value={item.branch_name} />}
        footerStart={
          can('DELETE') && (
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete item
            </Button>
          )
        }
      />

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this item?"
        description={
          <>
            <strong>{item.item_name}</strong> will be removed from the menu for good. To
            take it off for a while, mark it out of stock or set it to Inactive instead.
          </>
        }
        confirmLabel="Delete item"
        isWorking={deleteItem.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </>
  )
}
