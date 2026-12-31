import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { MenuCategoryInput } from '@/api/menuCategories.types'
import type { SelectItem } from '@/components/common/Select'
import { FormGrid, FormLayout, FormSection } from '@/components/form/FormLayout'
import { ChoiceField, TextField, TextareaField } from '@/components/form/fields'
import { BACK_TO_CATEGORIES } from '@/pages/menu/categories/categories.routes'

/** Same rules as the API (fn_menu_category_insupd). */
const categorySchema = z.object({
  category_name: z
    .string()
    .trim()
    .min(2, 'Category name must be 2 to 100 characters')
    .max(100, 'Category name must be 2 to 100 characters')
    .regex(/[\p{L}\p{N}]/u, 'Category name must have letters or digits'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be at most 500 characters'),
  display_order: z
    .string()
    .trim()
    .regex(/^\d*$/, 'Display order must be a whole number')
    .refine((value) => value === '' || Number(value) <= 100000, {
      message: 'Display order must be between 0 and 100000',
    }),
  is_active: z.boolean(),
})

export type CategoryFormValues = z.infer<typeof categorySchema>

const STATUS_OPTIONS: SelectItem<string>[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive (hidden from the menu)' },
]

export type CategoryFormProps = {
  mode: 'create' | 'edit'
  defaultValues: CategoryFormValues
  /** Read-only facts about the record, e.g. its branch. */
  details?: ReactNode
  isSubmitting: boolean
  error: string
  onSubmit: (input: MenuCategoryInput) => void
  footerStart?: ReactNode
}

/** The fields shared by the create and edit screens. */
export function CategoryForm({
  mode,
  defaultValues,
  details,
  isSubmitting,
  error,
  onSubmit,
  footerStart,
}: CategoryFormProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues,
  })

  const submit = handleSubmit((values) =>
    onSubmit({
      category_name: values.category_name,
      description: values.description,
      display_order: values.display_order === '' ? null : Number(values.display_order),
      is_active: values.is_active,
    }),
  )

  return (
    <FormLayout
      title={mode === 'create' ? 'Add category' : 'Edit category'}
      description={
        mode === 'create'
          ? 'A section of the menu, e.g. Hot Coffee or Desserts, in the branch picked in the header.'
          : 'Change the name, description, position or status of this category.'
      }
      backTo={BACK_TO_CATEGORIES}
      cancelTo={BACK_TO_CATEGORIES.to}
      submitLabel={mode === 'create' ? 'Create category' : 'Save changes'}
      isSubmitting={isSubmitting}
      error={error}
      footerStart={footerStart}
      onSubmit={submit}
    >
      <FormSection>
        <FormGrid>
          <TextField
            label="Category name"
            required
            autoFocus
            maxLength={100}
            placeholder="e.g. Hot Coffee"
            autoComplete="off"
            error={errors.category_name?.message}
            {...register('category_name')}
          />

          <TextField
            label="Display order"
            inputMode="numeric"
            maxLength={6}
            placeholder={mode === 'create' ? 'Last if left blank' : 'Keep as it is'}
            hint="Lower numbers show first on the menu."
            autoComplete="off"
            error={errors.display_order?.message}
            {...register('display_order')}
          />

          <Controller
            control={control}
            name="is_active"
            render={({ field }) => (
              <ChoiceField
                label="Status"
                options={STATUS_OPTIONS}
                value={field.value ? 'active' : 'inactive'}
                onChange={(value) => field.onChange(value === 'active')}
                error={errors.is_active?.message}
              />
            )}
          />

          {details}
        </FormGrid>

        <TextareaField
          label="Description"
          maxLength={500}
          rows={3}
          placeholder="e.g. Espresso, cappuccino, latte and more"
          hint="Shown under the category name on the menu."
          error={errors.description?.message}
          {...register('description')}
        />
      </FormSection>
    </FormLayout>
  )
}
