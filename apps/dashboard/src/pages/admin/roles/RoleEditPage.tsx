import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useDeleteRole, useRole, useUpdateRole } from '@/api/roles.queries'
import type { RoleInput } from '@/api/roles.types'
import { Button } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { ReadOnlyField } from '@/components/form/fields'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { RoleForm } from '@/pages/admin/roles/RoleForm'
import { BACK_TO_ROLES, ROLES_PATH } from '@/pages/admin/roles/roles.routes'

export function RoleEditPage() {
  const { roleId: roleIdParam } = useParams()
  const roleId = Number(roleIdParam)
  const { canView, can } = usePagePermission('ROLES')
  const { data: role, isPending, error, refetch } = useRole(roleId)
  const updateRole = useUpdateRole(roleId)
  const deleteRole = useDeleteRole()
  const navigate = useNavigate()

  const [confirmingDelete, setConfirmingDelete] = useState(false)

  async function handleSubmit(input: RoleInput) {
    try {
      await updateRole.mutateAsync(input)
      toast.success(`${input.role_name} updated`)
      navigate(ROLES_PATH)
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  async function handleDelete() {
    if (!role) return
    try {
      await deleteRole.mutateAsync({
        roleId: role.role_id,
        businessId: role.business_id,
      })
      toast.success(`${role.role_name} deleted`)
      navigate(ROLES_PATH, { replace: true })
    } catch (err) {
      setConfirmingDelete(false)
      toast.error(getApiErrorMessage(err, 'Could not delete this role.'))
    }
  }

  if (!canView || !can('UPDATE')) return <NoAccess what="editing roles" />

  // Nothing to prefill yet, so the shell stands in for the fields
  if (isPending || error || !role) {
    return (
      <FormLayout
        title="Edit role"
        backTo={BACK_TO_ROLES}
        cancelTo={ROLES_PATH}
        isLoading={isPending}
        loadError={
          error ? getApiErrorMessage(error, 'Could not load this role.') : undefined
        }
        onRetry={() => void refetch()}
        submitDisabled
        onSubmit={(event) => event.preventDefault()}
      >
        {null}
      </FormLayout>
    )
  }

  return (
    <>
      <RoleForm
        mode="edit"
        lockBusiness
        businesses={[{ business_id: role.business_id, business_name: role.business_name }]}
        defaultValues={{
          business_id: String(role.business_id),
          role_name: role.role_name,
          is_active: role.is_active,
        }}
        isSubmitting={updateRole.isPending}
        error={
          updateRole.error
            ? getApiErrorMessage(updateRole.error, 'Could not save this role.')
            : ''
        }
        onSubmit={(input) => void handleSubmit(input)}
        details={
          <ReadOnlyField
            label="Role code"
            value={role.role_code}
            hint={`Held by ${role.user_count} ${role.user_count === 1 ? 'user' : 'users'}.`}
          />
        }
        footerStart={
          can('DELETE') &&
          !role.is_system && (
            <Button variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => setConfirmingDelete(true)}>
              <Trash2 className="size-4" aria-hidden="true" />
              Delete role
            </Button>
          )
        }
      />

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this role?"
        description={
          <>
            <strong>{role.role_name}</strong> will be removed for good.
            {role.user_count > 0 && (
              <>
                {' '}
                It is held by {role.user_count}{' '}
                {role.user_count === 1 ? 'user' : 'users'}, so this may be refused.
              </>
            )}
          </>
        }
        confirmLabel="Delete role"
        isWorking={deleteRole.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </>
  )
}
