import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock } from 'lucide-react'
import { z } from 'zod'
import type { UserInput } from '@/api/users.types'
import type { SelectItem } from '@/components/common/Select'
import { FormGrid, FormLayout, FormSection } from '@/components/form/FormLayout'
import {
  ChoiceField,
  MultiChoiceField,
  ReadOnlyField,
  TextField,
} from '@/components/form/fields'
import { BACK_TO_USERS } from '@/pages/admin/users/users.routes'

/**
 * mobile_no is optional and sent as "" to clear a stored number, which is what the
 * API expects. Roles and branches are ids, and replace whatever the user holds in
 * this business — so the form always sends the full list, not a change to it.
 */
const userSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(150, 'Full name must be at most 150 characters'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter an email')
    .max(255, 'Email must be at most 255 characters')
    .email('Please enter a valid email'),
  mobile_no: z
    .string()
    .trim()
    .regex(/^([0-9]{10,15})?$/, 'Mobile number must be 10 to 15 digits'),
  role_ids: z.array(z.number()).min(1, 'Please choose at least one role'),
  branch_ids: z.array(z.number()),
  is_active: z.boolean(),
})

export type UserFormValues = z.infer<typeof userSchema>

const STATUS_OPTIONS: SelectItem<'active' | 'inactive'>[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export type UserFormProps = {
  mode: 'create' | 'edit'
  /** The business the member belongs to; it is the one picked in the header. */
  businessId: number
  defaultValues: UserFormValues
  roleOptions: SelectItem<number>[]
  branchOptions: SelectItem<number>[]
  /** A picker that could not load, e.g. roles; blocks saving with a wrong list. */
  optionsError?: string
  /** Read-only facts about the record, e.g. when they last signed in. */
  details?: ReactNode
  isSubmitting: boolean
  /** Message of a failed save. */
  error: string
  onSubmit: (input: UserInput) => void
  /** Extra footer controls, e.g. Remove on the edit screen. */
  footerStart?: ReactNode
  /** Name, email and mobile shown read-only (the user is in other businesses). */
  lockProfile?: boolean
  /** Roles and status shown read-only (the caller is editing themselves). */
  lockRolesAndStatus?: boolean
  /** Nothing can be saved (e.g. a non-owner looking at an owner). */
  readOnly?: boolean
  /** Why parts of the form are locked. */
  notes?: string[]
}

/** The fields shared by the add and edit screens. */
export function UserForm({
  mode,
  businessId,
  defaultValues,
  roleOptions,
  branchOptions,
  optionsError,
  details,
  isSubmitting,
  error,
  onSubmit,
  footerStart,
  lockProfile = false,
  lockRolesAndStatus = false,
  readOnly = false,
  notes = [],
}: UserFormProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues,
  })

  const labelsOf = (
    ids: number[],
    options: { value: number; label: string }[],
  ) =>
    ids
      .map((id) => options.find((option) => option.value === id)?.label)
      .filter(Boolean)
      .join(', ') || '—'

  const submit = handleSubmit((values) =>
    onSubmit({
      business_id: businessId,
      full_name: values.full_name,
      email: values.email,
      mobile_no: values.mobile_no,
      role_ids: values.role_ids,
      branch_ids: values.branch_ids,
      is_active: values.is_active,
    }),
  )

  return (
    <FormLayout
      title={mode === 'create' ? 'Add user' : 'Edit user'}
      description={
        mode === 'create'
          ? 'Add someone to this business; a new account gets an email to set a password.'
          : 'Change their details, roles and branches in this business.'
      }
      backTo={BACK_TO_USERS}
      cancelTo={BACK_TO_USERS.to}
      submitLabel={mode === 'create' ? 'Add user' : 'Save changes'}
      isSubmitting={isSubmitting}
      submitDisabled={Boolean(optionsError) || readOnly}
      error={error || optionsError || ''}
      footerStart={footerStart}
      onSubmit={submit}
    >
      <FormSection>
        {notes.length > 0 && (
          <ul className="flex flex-col gap-1.5 rounded-[10px] border border-border bg-muted px-4 py-3 text-[13px] text-muted-foreground">
            {notes.map((note) => (
              <li key={note} className="flex items-start gap-2">
                <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {note}
              </li>
            ))}
          </ul>
        )}
        <FormGrid>
          {lockProfile || readOnly ? (
            <>
              {/* Values stay in the form, so a save sends them back unchanged */}
              <ReadOnlyField
                label="Full name"
                value={defaultValues.full_name}
              />
              <ReadOnlyField label="Email" value={defaultValues.email || '—'} />
              <ReadOnlyField
                label="Mobile"
                value={defaultValues.mobile_no || '—'}
              />
            </>
          ) : (
            <>
              <TextField
                label="Full name"
                required
                autoFocus
                maxLength={150}
                placeholder="e.g. Rahul Verma"
                autoComplete="off"
                error={errors.full_name?.message}
                {...register('full_name')}
              />

              <TextField
                label="Email"
                required
                type="email"
                maxLength={255}
                placeholder="name@example.com"
                autoComplete="off"
                error={errors.email?.message}
                {...register('email')}
              />

              <TextField
                label="Mobile"
                inputMode="numeric"
                maxLength={15}
                placeholder="10 to 15 digits"
                autoComplete="off"
                error={errors.mobile_no?.message}
                {...register('mobile_no')}
              />
            </>
          )}

          {lockRolesAndStatus || readOnly ? (
            <ReadOnlyField
              label="Roles"
              value={labelsOf(defaultValues.role_ids, roleOptions)}
            />
          ) : (
            <Controller
              control={control}
              name="role_ids"
              render={({ field }) => (
                <MultiChoiceField
                  label="Roles"
                  required
                  placeholder="Select roles"
                  options={roleOptions}
                  values={field.value}
                  onChange={field.onChange}
                  error={errors.role_ids?.message}
                />
              )}
            />
          )}

          {readOnly ? (
            <ReadOnlyField
              label="Branches"
              value={
                defaultValues.branch_ids.length
                  ? labelsOf(defaultValues.branch_ids, branchOptions)
                  : 'All branches'
              }
            />
          ) : (
            <Controller
              control={control}
              name="branch_ids"
              render={({ field }) => (
                <MultiChoiceField
                  label="Branches"
                  placeholder="All branches"
                  options={branchOptions}
                  values={field.value}
                  onChange={field.onChange}
                  error={errors.branch_ids?.message}
                />
              )}
            />
          )}

          {lockRolesAndStatus || readOnly ? (
            <ReadOnlyField
              label="Status"
              value={defaultValues.is_active ? 'Active' : 'Inactive'}
            />
          ) : (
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
          )}

          {details}
        </FormGrid>
      </FormSection>
    </FormLayout>
  )
}
