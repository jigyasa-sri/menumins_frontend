import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useRoleOptions } from '@/api/roles.queries'
import { useBranchOptions } from '@/api/branches.queries'
import { ALL_BUSINESSES, useCreateUser, useUserBusinessId } from '@/api/users.queries'
import type { UserInput } from '@/api/users.types'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { UserForm } from '@/pages/admin/users/UserForm'
import { useCaller } from '@/pages/admin/users/useCaller'
import { userAccess } from '@/pages/admin/users/userAccess'
import {
  BACK_TO_USERS,
  PICK_A_BUSINESS,
  USERS_PATH,
  userPath,
} from '@/pages/admin/users/users.routes'

export function UserCreatePage() {
  const { canView, can } = usePagePermission('USERS')
  const businessId = useUserBusinessId()
  const needsBusiness = businessId === null || businessId === ALL_BUSINESSES

  const roles = useRoleOptions()
  const branches = useBranchOptions(!needsBusiness)
  const createUser = useCreateUser()
  const navigate = useNavigate()
  const caller = useCaller()

  const access = userAccess({
    ...caller,
    member: null,
    roles: (roles.data ?? []).map((role) => ({
      id: role.role_id,
      code: role.role_code,
      name: role.role_name,
    })),
    branches: (branches.data ?? []).map((branch) => ({
      id: branch.branch_id,
      name: branch.branch_name,
    })),
  })

  async function handleSubmit(input: UserInput) {
    try {
      const result = await createUser.mutateAsync(input)
      // A new account only becomes usable through the emailed link, so a failed
      // send is worth saying out loud rather than a plain "added".
      if (result.is_new_user && !result.email_sent) {
        toast.warning(
          `${input.full_name} was added, but the invite email could not be sent. They can use "Forgot password" instead.`,
        )
      } else {
        toast.success(
          result.is_new_user
            ? `${input.full_name} added; an invite is on its way to ${input.email}`
            : `${input.full_name} added to this business`,
        )
      }
      navigate(userPath(result.user_id), { replace: true })
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  if (!canView || !can('ADD')) return <NoAccess what="adding users" />

  if (needsBusiness) {
    return (
      <FormLayout
        title="Add user"
        backTo={BACK_TO_USERS}
        cancelTo={USERS_PATH}
        loadError={PICK_A_BUSINESS}
        submitDisabled
        onSubmit={(event) => event.preventDefault()}
      >
        {null}
      </FormLayout>
    )
  }

  return (
    <UserForm
      mode="create"
      businessId={businessId}
      defaultValues={{
        full_name: '',
        email: '',
        mobile_no: '',
        role_ids: [],
        branch_ids: [],
        is_active: true,
      }}
      roleOptions={access.roleOptions}
      branchOptions={access.branchOptions}
      optionsError={
        roles.error
          ? getApiErrorMessage(roles.error, 'Could not load the roles to pick from.')
          : undefined
      }
      isSubmitting={createUser.isPending}
      error={
        createUser.error
          ? getApiErrorMessage(createUser.error, 'Could not add this user.')
          : ''
      }
      onSubmit={(input) => void handleSubmit(input)}
    />
  )
}
