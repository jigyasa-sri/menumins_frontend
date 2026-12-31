import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  PICK_A_BRANCH,
  useCreateCategory,
  useMenuScope,
} from '@/api/menuCategories.queries'
import type { MenuCategoryInput } from '@/api/menuCategories.types'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { CategoryForm } from '@/pages/menu/categories/CategoryForm'
import {
  BACK_TO_CATEGORIES,
  categoryPath,
} from '@/pages/menu/categories/categories.routes'

export function CategoryCreatePage() {
  const { canView, can } = usePagePermission('MENU_CATEGORIES')
  const scope = useMenuScope()
  const createCategory = useCreateCategory()
  const navigate = useNavigate()

  async function handleSubmit(input: MenuCategoryInput) {
    try {
      const categoryId = await createCategory.mutateAsync(input)
      toast.success(`${input.category_name} created`)
      navigate(categoryPath(categoryId), { replace: true })
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  if (!canView || !can('ADD')) return <NoAccess what="adding menu categories" />

  // A category belongs to one branch, so there is nothing to file it under yet
  if (scope === null) {
    return (
      <FormLayout
        title="Add category"
        backTo={BACK_TO_CATEGORIES}
        cancelTo={BACK_TO_CATEGORIES.to}
        loadError={PICK_A_BRANCH}
        submitDisabled
        onSubmit={(event) => event.preventDefault()}
      >
        {null}
      </FormLayout>
    )
  }

  return (
    <CategoryForm
      // A new branch in the header is a fresh form
      key={`${scope.businessId}-${scope.branchId}`}
      mode="create"
      defaultValues={{
        category_name: '',
        description: '',
        display_order: '',
        is_active: true,
      }}
      isSubmitting={createCategory.isPending}
      error={
        createCategory.error
          ? getApiErrorMessage(createCategory.error, 'Could not create this category.')
          : ''
      }
      onSubmit={(input) => void handleSubmit(input)}
    />
  )
}
