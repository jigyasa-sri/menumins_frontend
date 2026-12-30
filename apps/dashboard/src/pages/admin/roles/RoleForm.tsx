import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { RoleInput } from '@/api/roles.types'
import { FormGrid, FormLayout, FormSection } from '@/components/form/FormLayout'
import {
  ChoiceField,
  ReadOnlyField,
  SelectField,
  TextField,
} from '@/components/form/fields'
import type { SelectItem } from '@/components/common/Select'
import { BACK_TO_ROLES } from '@/pages/admin/roles/roles.routes'

/**
 * business_id is a string here because that is what a <select> holds; it is turned
 * back into a number on submit. Keeping it in the form at all matters for a super
 * admin working in "All Businesses", who has to say which business the role is for.
 */
const roleSchema = z.object({
  business_id: z.string().min(1, 'Please choose a business'),
  role_name: z
    .string()
    .trim()
    .min(2, 'Role name must be at least 2 characters')
    .max(100, 'Role name must be at most 100 characters'),
  is_active: z.boolean(),
})

export type RoleFormValues = z.infer<typeof roleSchema>

/** is_active is a boolean on the record; the field trades in these two labels. */
const STATUS_OPTIONS: SelectItem<'active' | 'inactive'>[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export type RoleBusinessOption = {
  business_id: number
  business_name: string
}

export type RoleFormProps = {
  mode: 'create' | 'edit'
  defaultValues: RoleFormValues
  /** Businesses the role may belong to; a locked or single one is shown read-only. */
  businesses: RoleBusinessOption[]
  /** An existing role never moves to another business. */
  lockBusiness?: boolean
  /** Read-only facts about the record, e.g. its generated code. */
  details?: ReactNode
  isSubmitting: boolean
  /** Message of a failed save. */
  error: string
  onSubmit: (input: RoleInput) => void
  /** Extra footer controls, e.g. Delete on the edit screen. */
  footerStart?: ReactNode
}

/** The fields shared by the create and edit screens. */
export function RoleForm({
  mode,
  defaultValues,
  businesses,
  lockBusiness = false,
  details,
  isSubmitting,
  error,
  onSubmit,
  footerStart,
}: RoleFormProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues,
  })

  // One business to choose from is not a choice; it is shown and sent as a hidden field
  const businessIsFixed = lockBusiness || businesses.length <= 1
  const selectedBusiness = businesses.find(
    (business) => String(business.business_id) === defaultValues.business_id,
  )

  const submit = handleSubmit((values) =>
    onSubmit({
      business_id: Number(values.business_id),
      role_name: values.role_name,
      is_active: values.is_active,
    }),
  )

  return (
    <FormLayout
      title={mode === 'create' ? 'Add role' : 'Edit role'}
      description={
        mode === 'create'
          ? 'Create a role, then give it page permissions.'
          : 'Change the name or turn the role off; its code never changes.'
      }
      backTo={BACK_TO_ROLES}
      cancelTo={BACK_TO_ROLES.to}
      submitLabel={mode === 'create' ? 'Create role' : 'Save changes'}
      isSubmitting={isSubmitting}
      error={error}
      footerStart={footerStart}
      onSubmit={submit}
    >
      <FormSection>
        <FormGrid>
          {businessIsFixed ? (
            <>
              {/* Hidden inputs take no grid cell, so the row still reads as three */}
              <input type="hidden" {...register('business_id')} />
              <ReadOnlyField
                label="Business"
                value={selectedBusiness?.business_name ?? 'Not available'}
                error={errors.business_id?.message}
              />
            </>
          ) : (
            <SelectField
              label="Business"
              required
              placeholder="Select a business"
              options={businesses.map((business) => ({
                value: business.business_id,
                label: business.business_name,
              }))}
              error={errors.business_id?.message}
              {...register('business_id')}
            />
          )}

          <TextField
            label="Role name"
            required
            autoFocus
            maxLength={100}
            placeholder="e.g. Head Chef"
            autoComplete="off"
            error={errors.role_name?.message}
            {...register('role_name')}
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
      </FormSection>
    </FormLayout>
  )
}
