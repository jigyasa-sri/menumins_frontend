import type { ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { FoodType, MenuItemInput } from '@/api/menuItems.types'
import type { SelectItem } from '@/components/common/Select'
import { FormGrid, FormLayout, FormSection } from '@/components/form/FormLayout'
import { ChoiceField, TextField, TextareaField } from '@/components/form/fields'
import { BACK_TO_ITEMS } from '@/pages/menu/items/items.routes'
import { ItemImage } from '@/pages/menu/items/itemDisplay'
import { FOOD_TYPE_LABEL } from '@/pages/menu/items/itemFormat'

const PRICE_MESSAGE = 'Price must be between 0 and 100000, with up to 2 decimals'
const ORDER_MESSAGE = 'Display order must be between 0 and 100000'

/** Same rules as the API (items.dto.ts, fn_menu_item_insupd). */
const itemSchema = z.object({
  category_id: z.number().int().positive('Please choose a category'),
  item_name: z
    .string()
    .trim()
    .min(2, 'Item name must be 2 to 150 characters')
    .max(150, 'Item name must be 2 to 150 characters')
    .regex(/[\p{L}\p{N}]/u, 'Item name must have letters or digits'),
  price: z
    .string()
    .trim()
    .min(1, 'Please enter a price')
    .regex(/^\d{1,6}(\.\d{1,2})?$/, PRICE_MESSAGE)
    .refine((value) => Number(value) <= 100000, { message: PRICE_MESSAGE }),
  food_type: z.enum(['VEG', 'NON_VEG', 'EGG']),
  image_url: z
    .string()
    .trim()
    .max(500, 'Image link must be at most 500 characters')
    .refine((value) => value === '' || /^https:\/\/[^\s]+$/i.test(value), {
      message: 'Image link must be an https:// link',
    }),
  display_order: z
    .string()
    .trim()
    .regex(/^\d*$/, 'Display order must be a whole number')
    .refine((value) => value === '' || Number(value) <= 100000, { message: ORDER_MESSAGE }),
  is_available: z.boolean(),
  is_active: z.boolean(),
  description: z.string().trim().max(500, 'Description must be at most 500 characters'),
})

export type ItemFormValues = z.infer<typeof itemSchema>

const FOOD_TYPE_OPTIONS: SelectItem<FoodType>[] = (
  Object.keys(FOOD_TYPE_LABEL) as FoodType[]
).map((type) => ({ value: type, label: FOOD_TYPE_LABEL[type] }))

const STOCK_OPTIONS: SelectItem<string>[] = [
  { value: 'in', label: 'In stock' },
  { value: 'out', label: 'Out of stock (shown as unavailable)' },
]

const STATUS_OPTIONS: SelectItem<string>[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive (hidden from the menu)' },
]

export type ItemFormProps = {
  mode: 'create' | 'edit'
  defaultValues: ItemFormValues
  categoryOptions: SelectItem<number>[]
  /** The category picker could not load; saving is blocked. */
  optionsError?: string
  /** Read-only facts about the record, e.g. its branch. */
  details?: ReactNode
  isSubmitting: boolean
  error: string
  onSubmit: (input: MenuItemInput) => void
  footerStart?: ReactNode
}

/** The fields shared by the add and edit screens. */
export function ItemForm({
  mode,
  defaultValues,
  categoryOptions,
  optionsError,
  details,
  isSubmitting,
  error,
  onSubmit,
  footerStart,
}: ItemFormProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues,
  })

  const imageUrl = useWatch({ control, name: 'image_url' }).trim()
  const itemName = useWatch({ control, name: 'item_name' })
  const showPreview = /^https:\/\/[^\s]+$/i.test(imageUrl)

  const submit = handleSubmit((values) =>
    onSubmit({
      category_id: values.category_id,
      item_name: values.item_name,
      description: values.description,
      price: Number(values.price),
      food_type: values.food_type,
      image_url: values.image_url,
      display_order: values.display_order === '' ? null : Number(values.display_order),
      is_available: values.is_available,
      is_active: values.is_active,
    }),
  )

  return (
    <FormLayout
      title={mode === 'create' ? 'Add item' : 'Edit item'}
      description={
        mode === 'create'
          ? 'A dish or drink on the menu of the branch picked in the header.'
          : 'Change the details, price, stock or status of this item.'
      }
      backTo={BACK_TO_ITEMS}
      cancelTo={BACK_TO_ITEMS.to}
      submitLabel={mode === 'create' ? 'Create item' : 'Save changes'}
      isSubmitting={isSubmitting}
      submitDisabled={Boolean(optionsError)}
      error={error || optionsError || ''}
      footerStart={footerStart}
      onSubmit={submit}
    >
      <FormSection>
        <FormGrid>
          <TextField
            label="Item name"
            required
            autoFocus
            maxLength={150}
            placeholder="e.g. Cafe Latte"
            autoComplete="off"
            error={errors.item_name?.message}
            {...register('item_name')}
          />

          <Controller
            control={control}
            name="category_id"
            render={({ field }) => (
              <ChoiceField
                label="Category"
                required
                placeholder="Select a category"
                options={categoryOptions}
                value={field.value}
                onChange={field.onChange}
                error={errors.category_id?.message}
              />
            )}
          />

          <TextField
            label="Price"
            required
            inputMode="decimal"
            maxLength={9}
            placeholder="e.g. 159"
            hint="0 for something given free, e.g. water."
            autoComplete="off"
            error={errors.price?.message}
            {...register('price')}
          />

          <Controller
            control={control}
            name="food_type"
            render={({ field }) => (
              <ChoiceField
                label="Food type"
                options={FOOD_TYPE_OPTIONS}
                value={field.value}
                onChange={field.onChange}
                error={errors.food_type?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="is_available"
            render={({ field }) => (
              <ChoiceField
                label="Stock"
                options={STOCK_OPTIONS}
                value={field.value ? 'in' : 'out'}
                onChange={(value) => field.onChange(value === 'in')}
                error={errors.is_available?.message}
              />
            )}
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

          <TextField
            label="Display order"
            inputMode="numeric"
            maxLength={6}
            placeholder={mode === 'create' ? 'Last if left blank' : 'Keep as it is'}
            hint="Position within its category; lower shows first."
            autoComplete="off"
            error={errors.display_order?.message}
            {...register('display_order')}
          />

          {details}
        </FormGrid>

        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <TextField
              label="Image link"
              type="url"
              maxLength={500}
              placeholder="https://..."
              hint="An https:// link to the picture. Leave blank for none."
              autoComplete="off"
              error={errors.image_url?.message}
              {...register('image_url')}
            />
          </div>
          {showPreview && (
            <ItemImage
              url={imageUrl}
              name={itemName || 'Item picture'}
              className="mt-7 size-20"
            />
          )}
        </div>

        <TextareaField
          label="Description"
          maxLength={500}
          rows={3}
          placeholder="e.g. Espresso with lots of steamed milk"
          hint="Shown under the item name on the menu."
          error={errors.description?.message}
          {...register('description')}
        />
      </FormSection>
    </FormLayout>
  )
}
