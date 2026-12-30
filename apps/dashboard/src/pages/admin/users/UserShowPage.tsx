import { useParams } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { ALL_BUSINESSES, useUser, useUserBusinessId } from '@/api/users.queries'
import { Badge } from '@/components/common/Badge'
import { ButtonLink } from '@/components/common/Button'
import { NoAccess } from '@/components/common/NoAccess'
import { DetailLayout, type DetailItem } from '@/components/detail/DetailLayout'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE, formatDateTime } from '@/lib/format'
import { usePagePermission } from '@/store/auth.store'
import {
  BACK_TO_USERS,
  PICK_A_BUSINESS,
  userEditPath,
} from '@/pages/admin/users/users.routes'

export function UserShowPage() {
  const { userId: userIdParam } = useParams()
  const userId = Number(userIdParam)
  const { canView, can } = usePagePermission('USERS')
  const businessId = useUserBusinessId()
  const needsBusiness = businessId === ALL_BUSINESSES
  const { data: user, isPending, error, refetch } = useUser(userId)

  if (!canView) return <NoAccess what="the users page" />

  const items: DetailItem[] = user
    ? [
        { label: 'Full name', value: user.full_name },
        { label: 'Email', value: user.email ?? EMPTY_VALUE },
        { label: 'Mobile', value: user.mobile_no ?? EMPTY_VALUE },
        {
          label: 'Roles in this business',
          value:
            user.roles.length === 0 ? (
              EMPTY_VALUE
            ) : (
              <span className="flex flex-wrap items-center gap-1.5">
                {user.roles.map((role) => (
                  <Badge
                    key={role.role_id}
                    variant={role.is_active ? 'accent' : 'neutral'}
                  >
                    {role.role_name}
                  </Badge>
                ))}
              </span>
            ),
        },
        {
          label: 'Branches',
          value:
            user.branches.length === 0 ? (
              'All branches'
            ) : (
              <span className="flex flex-wrap items-center gap-1.5">
                {user.branches.map((branch) => (
                  <Badge
                    key={branch.branch_id}
                    variant={branch.is_active ? 'accent' : 'neutral'}
                  >
                    {branch.branch_name}
                  </Badge>
                ))}
              </span>
            ),
        },
        {
          label: 'Status',
          value: (
            <span className="flex flex-wrap items-center gap-1.5">
              <Badge variant={user.is_active ? 'success' : 'neutral'}>
                {user.is_active ? 'Active' : 'Inactive'}
              </Badge>
              {user.is_owner && <Badge variant="warning">Owner</Badge>}
              {!user.is_login_active && (
                <Badge variant="destructive">Sign-in disabled</Badge>
              )}
            </span>
          ),
        },
        {
          label: 'Verified',
          value: (
            <span className="flex flex-wrap items-center gap-1.5">
              <Badge variant={user.is_email_verified ? 'success' : 'neutral'}>
                Email {user.is_email_verified ? 'verified' : 'unverified'}
              </Badge>
              <Badge variant={user.is_phone_verified ? 'success' : 'neutral'}>
                Phone {user.is_phone_verified ? 'verified' : 'unverified'}
              </Badge>
            </span>
          ),
        },
        {
          label: 'Other businesses',
          value: user.other_business_count,
        },
        {
          label: 'Last signed in',
          value: user.last_login_on ? formatDateTime(user.last_login_on) : 'Never',
        },
        { label: 'Added', value: formatDateTime(user.added_on) },
        {
          label: 'Last modified',
          value: user.modify_on ? formatDateTime(user.modify_on) : EMPTY_VALUE,
        },
      ]
    : []

  return (
    <DetailLayout
      title={user?.full_name ?? 'User'}
      description={user?.email ?? undefined}
      backTo={BACK_TO_USERS}
      actions={
        user &&
        can('UPDATE') && (
          <ButtonLink to={userEditPath(user.user_id)} variant="secondary">
            <Pencil className="size-4" aria-hidden="true" />
            Edit user
          </ButtonLink>
        )
      }
      items={items}
      isLoading={!needsBusiness && isPending}
      error={
        needsBusiness
          ? PICK_A_BUSINESS
          : error
            ? getApiErrorMessage(error, 'Could not load this user.')
            : undefined
      }
      onRetry={needsBusiness ? undefined : () => void refetch()}
    />
  )
}
