import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  PICK_A_BRANCH,
  useCategoryOptions,
  useMenuScope,
} from '@/api/menuCategories.queries'
import { useCreateItem } from '@/api/menuItems.queries'
import type { MenuItemInput } from '@/api/menuItems.types'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { ItemForm } from '@/pages/menu/items/ItemForm'
import { categoryPickerOptions } from '@/pages/menu/items/itemCategories'
import {
  BACK_TO_ITEMS,
  CATEGORY_PARAM,
  ITEMS_PATH,
  itemPath,
  parseCategoryParam,
} from '@/pages/menu/items/items.routes'

export function ItemCreatePage() {
  const { canView, can } = usePagePermission('MENU_ITEMS')
  const scope = useMenuScope()
  const categories = useCategoryOptions()
  const createItem = useCreateItem()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  async function handleSubmit(input: MenuItemInput) {
    try {
      const itemId = await createItem.mutateAsync(input)
      toast.success(`${input.item_name} added`)
      navigate(itemPath(itemId), { replace: true })
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  if (!canView || !can('ADD')) return <NoAccess what="adding menu items" />

  // The form waits for the categories, so the one asked for in the link is picked
  if (scope === null || categories.isPending || categories.error) {
    return (
      <FormLayout
        title="Add item"
        backTo={BACK_TO_ITEMS}
        cancelTo={ITEMS_PATH}
        isLoading={scope !== null && categories.isPending}
        loadError={
          scope === null
            ? PICK_A_BRANCH
            : categories.error
              ? getApiErrorMessage(categories.error, 'Could not load the categories.')
              : undefined
        }
        onRetry={scope === null ? undefined : () => void categories.refetch()}
        submitDisabled
        onSubmit={(event) => event.preventDefault()}
      >
        {null}
      </FormLayout>
    )
  }

  if (categories.data.length === 0) {
    return (
      <FormLayout
        title="Add item"
        backTo={BACK_TO_ITEMS}
        cancelTo={ITEMS_PATH}
        loadError="This branch has no active category yet. Add a category first, then its items."
        submitDisabled
        onSubmit={(event) => event.preventDefault()}
      >
        {null}
      </FormLayout>
    )
  }

  const asked = parseCategoryParam(searchParams.get(CATEGORY_PARAM))
  const categoryId = categories.data.some((category) => category.category_id === asked)
    ? (asked as number)
    : categories.data.length === 1
      ? categories.data[0].category_id
      : 0

  return (
    <ItemForm
      mode="create"
      defaultValues={{
        category_id: categoryId,
        item_name: '',
        price: '',
        food_type: 'VEG',
        image_url: '',
        display_order: '',
        is_available: true,
        is_active: true,
        description: '',
      }}
      categoryOptions={categoryPickerOptions(categories.data)}
      isSubmitting={createItem.isPending}
      error={
        createItem.error
          ? getApiErrorMessage(createItem.error, 'Could not add this item.')
          : ''
      }
      onSubmit={(input) => void handleSubmit(input)}
    />
  )
}
