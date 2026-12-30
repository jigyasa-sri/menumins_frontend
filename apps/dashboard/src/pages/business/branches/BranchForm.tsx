import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { BranchInput } from '@/api/branches.types'
import type { SelectItem } from '@/components/common/Select'
import { FormGrid, FormLayout, FormSection } from '@/components/form/FormLayout'
import {
  ChoiceField,
  ReadOnlyField,
  SelectField,
  TextField,
} from '@/components/form/fields'
import { BACK_TO_BRANCHES } from '@/pages/business/branches/branches.routes'

/**
 * business_id is a string here because that is what a <select> holds; it is turned
 * back into a number on submit. Keeping it in the form at all matters for a super
 * admin working in "All Businesses", who has to say which business the branch is for.
 *
 * The state and city are not fields: a new branch takes the business's own, and an
 * update keeps whatever it has. They need a state / city lookup endpoint first.
 */
const branchSchema = z.object({
  business_id: z.string().min(1, 'Please choose a business'),
  branch_name: z
    .string()
    .trim()
    .min(2, 'Branch name must be at least 2 characters')
    .max(200, 'Branch name must be at most 200 characters'),
  branch_code: z
    .string()
    .trim()
    .max(20, 'Branch code must be at most 20 characters'),
  address: z.string().trim().max(300, 'Address must be at most 300 characters'),
  pincode: z
    .string()
    .trim()
    .regex(/^([0-9]{6})?$/, 'Pincode must be 6 digits'),
  contact_person: z
    .string()
    .trim()
    .max(100, 'Contact person must be at most 100 characters'),
  contact_mobile: z
    .string()
    .trim()
    .regex(/^([0-9]{10,15})?$/, 'Contact mobile must be 10 to 15 digits'),
  is_active: z.boolean(),
})

export type BranchFormValues = z.infer<typeof branchSchema>

export type BranchBusinessOption = {
  business_id: number
  business_name: string
}

const STATUS_OPTIONS: SelectItem<'active' | 'inactive'>[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export type BranchFormProps = {
  mode: 'create' | 'edit'
  defaultValues: BranchFormValues
  /** Businesses the branch may belong to; a locked or single one is shown read-only. */
  businesses: BranchBusinessOption[]
  /** An existing branch never moves to another business. */
  lockBusiness?: boolean
  /** Read-only facts about the record, e.g. its generated code. */
  details?: ReactNode
  isSubmitting: boolean
  /** Message of a failed save. */
  error: string
  onSubmit: (input: BranchInput) => void
  /** Extra footer controls, e.g. Delete on the edit screen. */
  footerStart?: ReactNode
}

/** The fields shared by the create and edit screens. */
export function BranchForm({
  mode,
  defaultValues,
  businesses,
  lockBusiness = false,
  details,
  isSubmitting,
  error,
  onSubmit,
  footerStart,
}: BranchFormProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BranchFormValues>({
    resolver: zodResolver(branchSchema),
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
      branch_name: values.branch_name,
      branch_code: values.branch_code,
      address: values.address,
      pincode: values.pincode,
      contact_person: values.contact_person,
      contact_mobile: values.contact_mobile,
      is_active: values.is_active,
    }),
  )

  return (
    <FormLayout
      title={mode === 'create' ? 'Add branch' : 'Edit branch'}
      description={
        mode === 'create'
          ? 'Create a branch; it takes the business’s city unless you move it later.'
          : 'Change the name, address or contact; its code never changes.'
      }
      backTo={BACK_TO_BRANCHES}
      cancelTo={BACK_TO_BRANCHES.to}
      submitLabel={mode === 'create' ? 'Create branch' : 'Save changes'}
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
            label="Branch name"
            required
            autoFocus
            maxLength={200}
            placeholder="e.g. Sector 62"
            autoComplete="off"
            error={errors.branch_name?.message}
            {...register('branch_name')}
          />

          {mode === 'create' && (
            <TextField
              label="Branch code"
              maxLength={20}
              placeholder="Made from the city if left blank"
              autoComplete="off"
              error={errors.branch_code?.message}
              {...register('branch_code')}
            />
          )}

          <TextField
            label="Address"
            maxLength={300}
            placeholder="e.g. Plot 4, Sector 62"
            autoComplete="off"
            error={errors.address?.message}
            {...register('address')}
          />

          <TextField
            label="Pincode"
            inputMode="numeric"
            maxLength={6}
            placeholder="6 digits"
            autoComplete="off"
            error={errors.pincode?.message}
            {...register('pincode')}
          />

          <TextField
            label="Contact person"
            maxLength={100}
            placeholder="e.g. Ravi Kumar"
            autoComplete="off"
            error={errors.contact_person?.message}
            {...register('contact_person')}
          />

          <TextField
            label="Contact mobile"
            inputMode="numeric"
            maxLength={15}
            placeholder="10 to 15 digits"
            autoComplete="off"
            error={errors.contact_mobile?.message}
            {...register('contact_mobile')}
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
