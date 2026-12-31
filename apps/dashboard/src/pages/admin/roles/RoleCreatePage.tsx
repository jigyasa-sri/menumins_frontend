import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useCreateRole, useRoleBusinessId } from '@/api/roles.queries'
import type { RoleInput } from '@/api/roles.types'
import { useFilableBusinesses } from '@/api/businesses.queries'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { RoleForm } from '@/pages/admin/roles/RoleForm'
import { BACK_TO_ROLES, rolePath } from '@/pages/admin/roles/roles.routes'

/** business_id 0 = All Businesses: no single business to file the new role under. */
const ALL_BUSINESSES = 0

export function RoleCreatePage() {
  const { canView, can } = usePagePermission('ROLES')
  const businessId = useRoleBusinessId()
  const createRole = useCreateRole()
  const navigate = useNavigate()

  // Working in one business fixes it; in "All Businesses" the user picks
  const fixedBusinessId =
    businessId !== null && businessId !== ALL_BUSINESSES ? businessId : null
  // A super admin's session holds only "All Businesses", so theirs come from the list
  const filable = useFilableBusinesses(fixedBusinessId)
  const businesses = filable.businesses
  const onlyBusinessId = businesses.length === 1 ? businesses[0].business_id : null
  const presetBusinessId = fixedBusinessId ?? onlyBusinessId

  async function handleSubmit(input: RoleInput) {
    try {
      const roleId = await createRole.mutateAsync(input)
      toast.success(`${input.role_name} created`)
      navigate(rolePath(roleId), { replace: true })
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  if (!canView || !can('ADD')) return <NoAccess what="creating roles" />

  // The form takes its preset business once, so it waits for the list
  if (filable.isPending || filable.error) {
    return (
      <FormLayout
        title="Add role"
        backTo={BACK_TO_ROLES}
        cancelTo={BACK_TO_ROLES.to}
        isLoading={filable.isPending}
        loadError={
          filable.error
            ? getApiErrorMessage(filable.error, 'Could not load businesses.')
            : undefined
        }
        onRetry={() => void filable.refetch()}
        submitDisabled
        onSubmit={(event) => event.preventDefault()}
      >
        {null}
      </FormLayout>
    )
  }

  return (
    <RoleForm
      mode="create"
      businesses={businesses}
      lockBusiness={fixedBusinessId !== null}
      defaultValues={{
        business_id: presetBusinessId === null ? '' : String(presetBusinessId),
        role_name: '',
        is_active: true,
      }}
      isSubmitting={createRole.isPending}
      error={
        createRole.error
          ? getApiErrorMessage(createRole.error, 'Could not create this role.')
          : ''
      }
      onSubmit={(input) => void handleSubmit(input)}
    />
  )
}
