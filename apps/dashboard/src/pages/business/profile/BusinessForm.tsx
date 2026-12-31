import type { ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BUSINESS_STATUS } from '@/api/businesses.types'
import { useCities, useStates } from '@/api/locations.queries'
import type { BackLink } from '@/components/common/PageHeader'
import type { SelectItem } from '@/components/common/Select'
import { FormGrid, FormLayout, FormSection } from '@/components/form/FormLayout'
import {
  ChoiceField,
  ReadOnlyField,
  SelectField,
  TextField,
} from '@/components/form/fields'

/** Same rules as the API (fn_business_check), so most mistakes never leave the form. */
const optional = (max: number, label: string) =>
  z.string().trim().max(max, `${label} must be at most ${max} characters`)

const baseSchema = z.object({
  business_name: z
    .string()
    .trim()
    .min(2, 'Business name must be at least 2 characters')
    .max(200, 'Business name must be at most 200 characters')
    .regex(/[\p{L}\p{N}]/u, 'Business name must contain letters or digits'),
  business_alias: optional(50, 'Short name'),
  slug: z
    .string()
    .trim()
    .max(100, 'Menu link must be at most 100 characters')
    .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, 'Use lower case letters, digits and -'),
  address: optional(300, 'Address'),
  state_id: z.string().min(1, 'Please choose a state'),
  city_id: z.string().min(1, 'Please choose a city'),
  pincode: z
    .string()
    .trim()
    .regex(/^([1-9][0-9]{5})?$/, 'Pincode must be 6 digits'),
  contact_person: optional(100, 'Contact person'),
  contact_mobile: z
    .string()
    .trim()
    .regex(/^([0-9]{10,15})?$/, 'Contact mobile must be 10 to 15 digits'),
  email: z.union([z.literal(''), z.string().trim().email('Enter a valid email')]),
  website: z
    .string()
    .trim()
    .max(200, 'Website must be at most 200 characters')
    .regex(/^(https?:\/\/\S+)?$/, 'Website must start with https://'),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^([0-9]{2}[A-Z0-9]{13})?$/, 'GSTIN must be 15 characters like 09ABCDE1234F1Z5'),
  pan_no: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^([A-Z]{5}[0-9]{4}[A-Z])?$/, 'PAN must be like ABCDE1234F'),
  status_id: z.string(),
  owner_name: optional(150, 'Owner name'),
  owner_email: z.string().trim(),
  owner_mobile: z
    .string()
    .trim()
    .regex(/^([0-9]{10,15})?$/, 'Owner mobile must be 10 to 15 digits'),
})

/** Registering also needs the owner's email; editing never touches the owner. */
const schemaFor = (mode: 'create' | 'edit') =>
  mode === 'create'
    ? baseSchema.superRefine((values, ctx) => {
        if (!values.owner_email) {
          ctx.addIssue({ code: 'custom', path: ['owner_email'], message: 'Owner email is required' })
        } else if (!z.string().email().safeParse(values.owner_email).success) {
          ctx.addIssue({ code: 'custom', path: ['owner_email'], message: 'Enter a valid email' })
        }
      })
    : baseSchema

export type BusinessFormValues = z.infer<typeof baseSchema>

const STATUS_OPTIONS: SelectItem<string>[] = [
  { value: String(BUSINESS_STATUS.ACTIVE), label: 'Active' },
  { value: String(BUSINESS_STATUS.PENDING), label: 'Pending' },
  { value: String(BUSINESS_STATUS.SUSPENDED), label: 'Suspended' },
  { value: String(BUSINESS_STATUS.CLOSED), label: 'Closed' },
]

export type BusinessFormProps = {
  mode: 'create' | 'edit'
  /** Only a super admin may change the name, GSTIN, PAN and status. */
  isSuperAdmin: boolean
  defaultValues: BusinessFormValues
  backTo: BackLink
  /** Read-only facts about the record, e.g. its menu link. */
  details?: ReactNode
  isSubmitting: boolean
  /** Message of a failed save. */
  error: string
  onSubmit: (values: BusinessFormValues) => void
  /** Extra footer controls, e.g. Close on the edit screen. */
  footerStart?: ReactNode
}

/** The fields shared by the register and edit screens. */
export function BusinessForm({
  mode,
  isSuperAdmin,
  defaultValues,
  backTo,
  details,
  isSubmitting,
  error,
  onSubmit,
  footerStart,
}: BusinessFormProps) {
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<BusinessFormValues>({
    resolver: zodResolver(schemaFor(mode)),
    defaultValues,
  })

  const stateId = useWatch({ control, name: 'state_id' })
  const states = useStates()
  const cities = useCities(stateId ? Number(stateId) : null)

  // Name, GSTIN and PAN are the super admin's to change once the business exists
  const locked = mode === 'edit' && !isSuperAdmin

  const stateOptions = (states.data ?? []).map((state) => ({
    value: state.state_id,
    label: state.state_name,
  }))
  const cityOptions = (cities.data ?? []).map((city) => ({
    value: city.city_id,
    label: city.city_name,
  }))

  return (
    <FormLayout
      title={mode === 'create' ? 'Register business' : 'Edit business profile'}
      description={
        mode === 'create'
          ? 'Creates the business with its main branch and invites the owner.'
          : locked
            ? 'Update the address and contact details. Name, GSTIN and PAN are changed by MenuMins support.'
            : 'Update the business details; its menu link never changes.'
      }
      backTo={backTo}
      cancelTo={backTo.to}
      submitLabel={mode === 'create' ? 'Register business' : 'Save changes'}
      isSubmitting={isSubmitting}
      error={error}
      footerStart={footerStart}
      onSubmit={handleSubmit(onSubmit)}
    >
      <FormSection title="Business details">
        <FormGrid>
          {locked ? (
            <ReadOnlyField label="Business name" value={defaultValues.business_name} />
          ) : (
            <TextField
              label="Business name"
              required
              autoFocus
              maxLength={200}
              placeholder="e.g. The Brew Corner"
              autoComplete="off"
              error={errors.business_name?.message}
              {...register('business_name')}
            />
          )}

          <TextField
            label="Short name"
            maxLength={50}
            placeholder="e.g. Brew Corner"
            autoComplete="off"
            error={errors.business_alias?.message}
            {...register('business_alias')}
          />

          {mode === 'create' && (
            <TextField
              label="Menu link"
              maxLength={100}
              placeholder="Made from the name if left blank"
              hint="Used in the public menu / QR address; it cannot be changed later."
              autoComplete="off"
              error={errors.slug?.message}
              {...register('slug')}
            />
          )}

          {locked ? (
            <>
              <ReadOnlyField label="GSTIN" value={defaultValues.gstin || '—'} />
              <ReadOnlyField label="PAN" value={defaultValues.pan_no || '—'} />
            </>
          ) : (
            <>
              <TextField
                label="GSTIN"
                maxLength={15}
                placeholder="e.g. 09ABCDE1234F1Z5"
                autoComplete="off"
                className="uppercase"
                error={errors.gstin?.message}
                {...register('gstin')}
              />
              <TextField
                label="PAN"
                maxLength={10}
                placeholder="e.g. ABCDE1234F"
                autoComplete="off"
                className="uppercase"
                error={errors.pan_no?.message}
                {...register('pan_no')}
              />
            </>
          )}

          <TextField
            label="Website"
            maxLength={200}
            placeholder="https://"
            autoComplete="off"
            error={errors.website?.message}
            {...register('website')}
          />

          {mode === 'edit' && isSuperAdmin && (
            <Controller
              control={control}
              name="status_id"
              render={({ field }) => (
                <ChoiceField
                  label="Status"
                  options={STATUS_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.status_id?.message}
                />
              )}
            />
          )}

          {details}
        </FormGrid>
      </FormSection>

      <FormSection title="Address">
        <FormGrid>
          <TextField
            label="Address"
            maxLength={300}
            placeholder="e.g. Shop 4, Sector 18"
            autoComplete="off"
            error={errors.address?.message}
            {...register('address')}
          />

          {/* Controlled: the options arrive after the form, and a registered native
              select would not pick the saved state / city once they do */}
          <Controller
            control={control}
            name="state_id"
            render={({ field }) => (
              <SelectField
                label="State"
                required
                placeholder={states.isPending ? 'Loading states…' : 'Select a state'}
                disabled={states.isPending}
                options={stateOptions}
                error={
                  errors.state_id?.message ??
                  (states.error ? 'Could not load states.' : undefined)
                }
                name={field.name}
                ref={field.ref}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(event) => {
                  field.onChange(event.target.value)
                  // A city belongs to one state: picking another state starts over
                  setValue('city_id', '')
                }}
              />
            )}
          />

          <Controller
            control={control}
            name="city_id"
            render={({ field }) => (
              <SelectField
                label="City"
                required
                placeholder={
                  !stateId
                    ? 'Select a state first'
                    : cities.isPending
                      ? 'Loading cities…'
                      : 'Select a city'
                }
                disabled={!stateId || cities.isPending}
                options={cityOptions}
                error={
                  errors.city_id?.message ??
                  (cities.error ? 'Could not load cities.' : undefined)
                }
                name={field.name}
                ref={field.ref}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(event.target.value)}
              />
            )}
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
        </FormGrid>
      </FormSection>

      <FormSection
        title="Contact"
        description={
          mode === 'create' ? 'Left blank, these take the owner’s details.' : undefined
        }
      >
        <FormGrid>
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
          <TextField
            label="Email"
            type="email"
            maxLength={255}
            placeholder="e.g. hello@brewcorner.in"
            autoComplete="off"
            error={errors.email?.message}
            {...register('email')}
          />
        </FormGrid>
      </FormSection>

      {mode === 'create' && (
        <FormSection
          title="Owner"
          description="A new email gets an account and a set-password email. An existing user becomes the owner and keeps their password."
        >
          <FormGrid>
            <TextField
              label="Owner email"
              required
              type="email"
              maxLength={255}
              placeholder="e.g. asha@example.com"
              autoComplete="off"
              error={errors.owner_email?.message}
              {...register('owner_email')}
            />
            <TextField
              label="Owner name"
              maxLength={150}
              placeholder="Needed for a new user"
              autoComplete="off"
              error={errors.owner_name?.message}
              {...register('owner_name')}
            />
            <TextField
              label="Owner mobile"
              inputMode="numeric"
              maxLength={15}
              placeholder="10 to 15 digits"
              autoComplete="off"
              error={errors.owner_mobile?.message}
              {...register('owner_mobile')}
            />
          </FormGrid>
        </FormSection>
      )}
    </FormLayout>
  )
}
