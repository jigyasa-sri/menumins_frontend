import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  PICK_A_BRANCH,
  useCategory,
  useDeleteCategory,
  useMenuScope,
  useUpdateCategory,
} from '@/api/menuCategories.queries'
import type { MenuCategoryInput } from '@/api/menuCategories.types'
import { Button } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { ReadOnlyField } from '@/components/form/fields'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { CategoryForm } from '@/pages/menu/categories/CategoryForm'
import {
  BACK_TO_CATEGORIES,
  CATEGORIES_PATH,
} from '@/pages/menu/categories/categories.routes'

export function CategoryEditPage() {
  const { categoryId: categoryIdParam } = useParams()
  const categoryId = Number(categoryIdParam)
  const { canView, can } = usePagePermission('MENU_CATEGORIES')
  const scope = useMenuScope()
  const { data: category, isPending, error, refetch } = useCategory(categoryId)
  const updateCategory = useUpdateCategory(categoryId)
  const deleteCategory = useDeleteCategory()
  const navigate = useNavigate()

  const [confirmingDelete, setConfirmingDelete] = useState(false)

  async function handleSubmit(input: MenuCategoryInput) {
    try {
      await updateCategory.mutateAsync(input)
      toast.success(`${input.category_name} updated`)
      navigate(CATEGORIES_PATH)
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  async function handleDelete() {
    if (!category) return
    try {
      await deleteCategory.mutateAsync(category.category_id)
      toast.success(`${category.category_name} deleted`)
      navigate(CATEGORIES_PATH, { replace: true })
    } catch (err) {
      setConfirmingDelete(false)
      toast.error(getApiErrorMessage(err, 'Could not delete this category.'))
    }
  }

  if (!canView || !can('UPDATE')) return <NoAccess what="editing menu categories" />

  // Nothing to prefill yet, so the shell stands in for the fields
  if (scope === null || isPending || error || !category) {
    return (
      <FormLayout
        title="Edit category"
        backTo={BACK_TO_CATEGORIES}
        cancelTo={CATEGORIES_PATH}
        isLoading={scope !== null && isPending}
        loadError={
          scope === null
            ? PICK_A_BRANCH
            : error
              ? getApiErrorMessage(error, 'Could not load this category.')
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
      <CategoryForm
        key={category.category_id}
        mode="edit"
        defaultValues={{
          category_name: category.category_name,
          description: category.description ?? '',
          display_order: String(category.display_order),
          is_active: category.is_active,
        }}
        isSubmitting={updateCategory.isPending}
        error={
          updateCategory.error
            ? getApiErrorMessage(updateCategory.error, 'Could not save this category.')
            : ''
        }
        onSubmit={(input) => void handleSubmit(input)}
        details={<ReadOnlyField label="Branch" value={category.branch_name} />}
        footerStart={
          can('DELETE') && (
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete category
            </Button>
          )
        }
      />

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this category?"
        description={
          <>
            <strong>{category.category_name}</strong> will be removed for good. A
            category that still has items cannot be deleted; set it to Inactive to
            hide it instead.
          </>
        }
        confirmLabel="Delete category"
        isWorking={deleteCategory.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </>
  )
}
