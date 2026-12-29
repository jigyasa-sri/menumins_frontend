import { useMemo, useState } from 'react'
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useDeleteRole, useRoleBusinessId, useRoles } from '@/api/roles.queries'
import type { Role } from '@/api/roles.types'
import { Badge } from '@/components/common/Badge'
import { ButtonLink } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { ListLayout, type ListColumn } from '@/components/list/ListLayout'
import { RowActions } from '@/components/list/RowActions'
import { formatDate } from '@/lib/format'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import {
  ROLE_CREATE_PATH,
  roleEditPath,
  rolePath,
} from '@/pages/admin/roles/roles.routes'

/** business_id 0 = All Businesses, where a role's own business is worth a column. */
const ALL_BUSINESSES = 0

type StatusFilter = 'all' | 'active' | 'inactive'

export function RoleListPage() {
  const { canView, can } = usePagePermission('ROLES')
  const businessId = useRoleBusinessId()
  const { data, isPending, isFetching, error, refetch } = useRoles()
  const deleteRole = useDeleteRole()

  const [status, setStatus] = useState<StatusFilter>('all')
  // The row being confirmed, so the dialog can name it even as the list refetches
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null)

  const canEdit = can('UPDATE')
  const canDelete = can('DELETE')
  const showBusiness = businessId === ALL_BUSINESSES

  const roles = useMemo(() => {
    const all = data ?? []
    if (status === 'all') return all
    return all.filter((role) => role.is_active === (status === 'active'))
  }, [data, status])

  const columns = useMemo<ListColumn<Role>[]>(() => {
    const list: ListColumn<Role>[] = [
      {
        key: 'role_name',
        header: 'Role',
        sortValue: (role) => role.role_name,
        searchValue: (role) => `${role.role_name} ${role.role_code}`,
        cell: (role) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{role.role_name}</span>
            <span className="text-[12px] text-muted-foreground">{role.role_code}</span>
          </div>
        ),
      },
      {
        key: 'business_name',
        header: 'Business',
        hideOnMobile: true,
        sortValue: (role) => role.business_name,
        searchValue: (role) => role.business_name,
        cell: (role) => role.business_name,
      },
      {
        key: 'user_count',
        header: 'Users',
        align: 'right',
        width: 'w-[90px]',
        sortValue: (role) => role.user_count,
        cell: (role) => role.user_count,
      },
      {
        key: 'is_active',
        header: 'Status',
        width: 'w-[150px]',
        sortValue: (role) => role.is_active,
        cell: (role) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={role.is_active ? 'success' : 'neutral'}>
              {role.is_active ? 'Active' : 'Inactive'}
            </Badge>
            {role.is_system && <Badge variant="accent">System</Badge>}
          </div>
        ),
      },
      {
        key: 'created_on',
        header: 'Created',
        width: 'w-[140px]',
        hideOnMobile: true,
        sortValue: (role) => role.created_on,
        cell: (role) => formatDate(role.created_on),
      },
    ]
    // Within a single business every row would repeat the same name
    return showBusiness ? list : list.filter((column) => column.key !== 'business_name')
  }, [showBusiness])

  async function handleDelete() {
    if (!roleToDelete) return
    try {
      await deleteRole.mutateAsync({
        roleId: roleToDelete.role_id,
        businessId: roleToDelete.business_id,
      })
      toast.success(`${roleToDelete.role_name} deleted`)
      setRoleToDelete(null)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete this role.'))
    }
  }

  if (!canView) return <NoAccess what="the roles page" />

  const addButton = can('ADD') ? (
    <ButtonLink to={ROLE_CREATE_PATH}>
      <Plus className="size-4" aria-hidden="true" />
      Add role
    </ButtonLink>
  ) : null

  return (
    <>
      <ListLayout
        title="Roles"
        description="Roles group the pages and actions a user is allowed to work with."
        actions={addButton}
        emptyAction={addButton}
        emptyTitle="No roles yet"
        emptyDescription="Add a role to start handing out page permissions."
        searchPlaceholder="Search roles..."
        columns={columns}
        rows={roles}
        rowKey={(role) => role.role_id}
        isLoading={isPending}
        isRefreshing={isFetching}
        error={error ? getApiErrorMessage(error, 'Could not load roles.') : undefined}
        onRetry={() => void refetch()}
        filters={
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
            aria-label="Filter by status"
            className="h-10 rounded-xl border border-input bg-card px-3 text-[14px]"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        }
        rowActions={(role) => (
          <RowActions
            actions={[
              { label: 'View role', icon: Eye, to: rolePath(role.role_id) },
              {
                label: 'Edit role',
                icon: Pencil,
                to: roleEditPath(role.role_id),
                hidden: !canEdit,
              },
              {
                label: role.is_system
                  ? 'A system role cannot be deleted'
                  : 'Delete role',
                icon: Trash2,
                variant: 'destructive',
                hidden: !canDelete,
                disabled: role.is_system,
                onClick: () => setRoleToDelete(role),
              },
            ]}
          />
        )}
      />

      <ConfirmDialog
        open={roleToDelete !== null}
        title="Delete this role?"
        description={
          roleToDelete && (
            <>
              <strong>{roleToDelete.role_name}</strong> will be removed for good.
              {roleToDelete.user_count > 0 && (
                <>
                  {' '}
                  It is held by {roleToDelete.user_count}{' '}
                  {roleToDelete.user_count === 1 ? 'user' : 'users'}, so this may be
                  refused.
                </>
              )}
            </>
          )
        }
        confirmLabel="Delete role"
        isWorking={deleteRole.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setRoleToDelete(null)}
      />
    </>
  )
}
