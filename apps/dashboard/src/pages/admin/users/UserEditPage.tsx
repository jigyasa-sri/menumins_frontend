import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { UserMinus } from 'lucide-react'
import { toast } from 'sonner'
import { useRoleOptions } from '@/api/roles.queries'
import { useBranchOptions } from '@/api/branches.queries'
import {
  ALL_BUSINESSES,
  useRemoveUser,
  useUpdateUser,
  useUser,
  useUserBusinessId,
} from '@/api/users.queries'
import type { UserInput } from '@/api/users.types'
import { Button } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { ReadOnlyField } from '@/components/form/fields'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE, formatDateTime } from '@/lib/format'
import { usePagePermission } from '@/store/auth.store'
import { UserForm } from '@/pages/admin/users/UserForm'
import { useCaller } from '@/pages/admin/users/useCaller'
import { userAccess } from '@/pages/admin/users/userAccess'
import {
  BACK_TO_USERS,
  PICK_A_BUSINESS,
  USERS_PATH,
} from '@/pages/admin/users/users.routes'

export function UserEditPage() {
  const { userId: userIdParam } = useParams()
  const userId = Number(userIdParam)
  const { canView, can } = usePagePermission('USERS')
  const businessId = useUserBusinessId()
  const needsBusiness = businessId === null || businessId === ALL_BUSINESSES

  const { data: user, isPending, error, refetch } = useUser(userId)
  const roles = useRoleOptions()
  const branches = useBranchOptions(!needsBusiness)
  const updateUser = useUpdateUser(userId)
  const removeUser = useRemoveUser()
  const navigate = useNavigate()
  const caller = useCaller()

  const [confirmingRemove, setConfirmingRemove] = useState(false)

  async function handleSubmit(input: UserInput) {
    try {
      await updateUser.mutateAsync(input)
      toast.success(`${input.full_name} updated`)
      navigate(USERS_PATH)
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  async function handleRemove() {
    if (!user) return
    try {
      await removeUser.mutateAsync({
        userId: user.user_id,
        businessId: businessId as number,
      })
      toast.success(`${user.full_name} removed`)
      navigate(USERS_PATH, { replace: true })
    } catch (err) {
      setConfirmingRemove(false)
      toast.error(getApiErrorMessage(err, 'Could not remove this user.'))
    }
  }

  if (!canView || !can('UPDATE')) return <NoAccess what="editing users" />

  // Nothing to prefill yet, so the shell stands in for the fields
  if (needsBusiness || isPending || error || !user) {
    return (
      <FormLayout
        title="Edit user"
        backTo={BACK_TO_USERS}
        cancelTo={USERS_PATH}
        isLoading={!needsBusiness && isPending}
        loadError={
          needsBusiness
            ? PICK_A_BUSINESS
            : error
              ? getApiErrorMessage(error, 'Could not load this user.')
              : undefined
        }
        onRetry={needsBusiness ? undefined : () => void refetch()}
        submitDisabled
        onSubmit={(event) => event.preventDefault()}
      >
        {null}
      </FormLayout>
    )
  }

  const access = userAccess({
    ...caller,
    member: {
      user_id: user.user_id,
      is_owner: user.is_owner,
      other_business_count: user.other_business_count,
      roles: user.roles.map((role) => ({
        id: role.role_id,
        code: role.role_code,
        name: role.role_name,
        is_active: role.is_active,
      })),
      branches: user.branches.map((branch) => ({
        id: branch.branch_id,
        name: branch.branch_name,
        is_active: branch.is_active,
      })),
    },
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

  return (
    <>
      <UserForm
        // The locks depend on who is looking; a fresh form if that changes
        key={`${user.user_id}-${caller.callerId}`}
        mode="edit"
        businessId={businessId}
        defaultValues={{
          full_name: user.full_name,
          email: user.email ?? '',
          mobile_no: user.mobile_no ?? '',
          role_ids: user.roles.map((role) => role.role_id),
          branch_ids: user.branches.map((branch) => branch.branch_id),
          is_active: user.is_active,
        }}
        roleOptions={access.roleOptions}
        branchOptions={access.branchOptions}
        lockProfile={access.lockProfile}
        lockRolesAndStatus={access.lockRolesAndStatus}
        readOnly={access.readOnly}
        notes={access.notes}
        optionsError={
          roles.error
            ? getApiErrorMessage(roles.error, 'Could not load the roles to pick from.')
            : undefined
        }
        isSubmitting={updateUser.isPending}
        error={
          updateUser.error
            ? getApiErrorMessage(updateUser.error, 'Could not save this user.')
            : ''
        }
        onSubmit={(input) => void handleSubmit(input)}
        details={
          <ReadOnlyField
            label="Last signed in"
            value={user.last_login_on ? formatDateTime(user.last_login_on) : EMPTY_VALUE}
          />
        }
        footerStart={
          can('DELETE') &&
          access.canRemove && (
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => setConfirmingRemove(true)}
            >
              <UserMinus className="size-4" aria-hidden="true" />
              Remove user
            </Button>
          )
        }
      />

      <ConfirmDialog
        open={confirmingRemove}
        title="Remove this user?"
        description={
          <>
            <strong>{user.full_name}</strong> loses access to this business and the
            roles they hold in it. Their account itself stays, along with any other
            business they belong to.
          </>
        }
        confirmLabel="Remove user"
        isWorking={removeUser.isPending}
        onConfirm={() => void handleRemove()}
        onCancel={() => setConfirmingRemove(false)}
      />
    </>
  )
}
