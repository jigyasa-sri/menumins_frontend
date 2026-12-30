import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useCreateRole, useRoleBusinessId } from '@/api/roles.queries'
import type { RoleInput } from '@/api/roles.types'
import { NoAccess } from '@/components/common/NoAccess'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission, useSelectableBusinesses } from '@/store/auth.store'
import { RoleForm } from '@/pages/admin/roles/RoleForm'
import { rolePath } from '@/pages/admin/roles/roles.routes'

/** business_id 0 = All Businesses: no single business to file the new role under. */
const ALL_BUSINESSES = 0

export function RoleCreatePage() {
  const { canView, can } = usePagePermission('ROLES')
  const businessId = useRoleBusinessId()
  const businesses = useSelectableBusinesses()
  const createRole = useCreateRole()
  const navigate = useNavigate()

  // Working in one business fixes it; in "All Businesses" the user picks
  const fixedBusinessId =
    businessId !== null && businessId !== ALL_BUSINESSES ? businessId : null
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
