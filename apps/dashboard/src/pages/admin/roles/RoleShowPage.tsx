import { useParams } from 'react-router-dom'
import { Pencil, ShieldCheck } from 'lucide-react'
import { useRole } from '@/api/roles.queries'
import { Badge } from '@/components/common/Badge'
import { ButtonLink } from '@/components/common/Button'
import { NoAccess } from '@/components/common/NoAccess'
import { DetailLayout, type DetailItem } from '@/components/detail/DetailLayout'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE, formatDateTime } from '@/lib/format'
import { usePagePermission } from '@/store/auth.store'
import {
  BACK_TO_ROLES,
  roleEditPath,
  rolePermissionsPath,
} from '@/pages/admin/roles/roles.routes'

export function RoleShowPage() {
  const { roleId: roleIdParam } = useParams()
  const roleId = Number(roleIdParam)
  const { canView, can } = usePagePermission('ROLES')
  const { data: role, isPending, error, refetch } = useRole(roleId)

  if (!canView) return <NoAccess what="the roles page" />

  const items: DetailItem[] = role
    ? [
        { label: 'Role name', value: role.role_name },
        { label: 'Role code', value: role.role_code },
        { label: 'Business', value: role.business_name },
        {
          label: 'Status',
          value: (
            <span className="flex flex-wrap items-center gap-1.5">
              <Badge variant={role.is_active ? 'success' : 'neutral'}>
                {role.is_active ? 'Active' : 'Inactive'}
              </Badge>
              {role.is_system && <Badge variant="accent">System role</Badge>}
            </span>
          ),
        },
        {
          label: 'Users with this role',
          value: role.user_count,
        },
        { label: 'Created', value: formatDateTime(role.created_on) },
        {
          label: 'Last modified',
          value: role.modify_on ? formatDateTime(role.modify_on) : EMPTY_VALUE,
        },
      ]
    : []

  return (
    <DetailLayout
      title={role?.role_name ?? 'Role'}
      description={role ? `Role of ${role.business_name}` : undefined}
      backTo={BACK_TO_ROLES}
      actions={
        role && (
          <>
            {can('PERMISSION') && (
              <ButtonLink to={rolePermissionsPath(role.role_id)} variant="secondary">
                <ShieldCheck className="size-4" aria-hidden="true" />
                Permissions
              </ButtonLink>
            )}
            {can('UPDATE') && (
              <ButtonLink to={roleEditPath(role.role_id)} variant="secondary">
                <Pencil className="size-4" aria-hidden="true" />
                Edit role
              </ButtonLink>
            )}
          </>
        )
      }
      items={items}
      isLoading={isPending}
      error={error ? getApiErrorMessage(error, 'Could not load this role.') : undefined}
      onRetry={() => void refetch()}
    />
  )
}
