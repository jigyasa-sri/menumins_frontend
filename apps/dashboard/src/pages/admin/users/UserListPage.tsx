import { useMemo, useState } from 'react'
import { Eye, Pencil, Plus, UserMinus } from 'lucide-react'
import { toast } from 'sonner'
import {
  ALL_BUSINESSES,
  useRemoveUser,
  useUserBusinessId,
  useUsers,
} from '@/api/users.queries'
import type { User } from '@/api/users.types'
import { Badge } from '@/components/common/Badge'
import { ButtonLink } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { Select, type SelectItem } from '@/components/common/Select'
import { ListLayout, type ListColumn } from '@/components/list/ListLayout'
import { RowActions } from '@/components/list/RowActions'
import { EMPTY_VALUE, formatDate } from '@/lib/format'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { useCaller } from '@/pages/admin/users/useCaller'
import { canRemoveRow } from '@/pages/admin/users/userAccess'
import {
  PICK_A_BUSINESS,
  USER_CREATE_PATH,
  userEditPath,
  userPath,
} from '@/pages/admin/users/users.routes'

type StatusFilter = 'all' | 'active' | 'inactive'
/** 'all' or the id of one of the roles held in this business. */
type RoleFilter = 'all' | number

const STATUS_OPTIONS: SelectItem<StatusFilter>[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function UserListPage() {
  const { canView, can } = usePagePermission('USERS')
  const businessId = useUserBusinessId()
  const { data, isPending, isFetching, error, refetch } = useUsers()
  const removeUser = useRemoveUser()

  const [status, setStatus] = useState<StatusFilter>('all')
  const [roleId, setRoleId] = useState<RoleFilter>('all')
  // The row being confirmed, so the dialog can name them even as the list refetches
  const [userToRemove, setUserToRemove] = useState<User | null>(null)

  const canEdit = can('UPDATE')
  const canDelete = can('DELETE')
  const caller = useCaller()
  const needsBusiness = businessId === ALL_BUSINESSES

  // The roles actually held in this business, so the filter needs no second call
  const roleOptions = useMemo<SelectItem<RoleFilter>[]>(() => {
    const byId = new Map<number, string>()
    for (const user of data ?? []) {
      for (const role of user.roles) byId.set(role.role_id, role.role_name)
    }
    return [
      { value: 'all', label: 'All roles' },
      ...[...byId.entries()]
        .sort((a, b) => a[1].localeCompare(b[1]))
        .map(([id, name]) => ({ value: id, label: name })),
    ]
  }, [data])

  const users = useMemo(() => {
    return (data ?? []).filter((user) => {
      if (status !== 'all' && user.is_active !== (status === 'active')) return false
      if (roleId !== 'all' && !user.roles.some((role) => role.role_id === roleId)) {
        return false
      }
      return true
    })
  }, [data, status, roleId])

  const columns = useMemo<ListColumn<User>[]>(
    () => [
      {
        key: 'full_name',
        header: 'Name',
        sortValue: (user) => user.full_name,
        searchValue: (user) =>
          `${user.full_name} ${user.email ?? ''} ${user.mobile_no ?? ''}`,
        cell: (user) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{user.full_name}</span>
            <span className="text-[12px] text-muted-foreground">
              {user.email ?? EMPTY_VALUE}
            </span>
          </div>
        ),
      },
      {
        key: 'mobile_no',
        header: 'Mobile',
        width: 'w-[140px]',
        hideOnMobile: true,
        sortValue: (user) => user.mobile_no,
        cell: (user) => user.mobile_no ?? EMPTY_VALUE,
      },
      {
        key: 'roles',
        header: 'Roles',
        hideOnMobile: true,
        searchValue: (user) => user.roles.map((role) => role.role_name).join(' '),
        sortValue: (user) => user.roles[0]?.role_name,
        cell: (user) =>
          user.roles.length === 0 ? (
            EMPTY_VALUE
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {user.roles.map((role) => (
                <Badge key={role.role_id} variant={role.is_active ? 'accent' : 'neutral'}>
                  {role.role_name}
                </Badge>
              ))}
            </div>
          ),
      },
      {
        key: 'is_active',
        header: 'Status',
        width: 'w-[180px]',
        sortValue: (user) => user.is_active,
        cell: (user) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={user.is_active ? 'success' : 'neutral'}>
              {user.is_active ? 'Active' : 'Inactive'}
            </Badge>
            {user.is_owner && <Badge variant="warning">Owner</Badge>}
          </div>
        ),
      },
      {
        key: 'added_on',
        header: 'Added',
        width: 'w-[140px]',
        hideOnMobile: true,
        sortValue: (user) => user.added_on,
        cell: (user) => formatDate(user.added_on),
      },
    ],
    [],
  )

  async function handleRemove() {
    if (!userToRemove) return
    try {
      await removeUser.mutateAsync({
        userId: userToRemove.user_id,
        businessId: businessId as number,
      })
      toast.success(`${userToRemove.full_name} removed`)
      setUserToRemove(null)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not remove this user.'))
    }
  }

  if (!canView) return <NoAccess what="the users page" />

  const addButton = can('ADD') ? (
    <ButtonLink to={USER_CREATE_PATH}>
      <Plus className="size-4" aria-hidden="true" />
      Add user
    </ButtonLink>
  ) : null

  return (
    <>
      <ListLayout
        title="Users"
        actions={needsBusiness ? null : addButton}
        emptyAction={addButton}
        emptyTitle="No users yet"
        emptyDescription="Add someone to the business and give them a role."
        searchPlaceholder="Search users..."
        columns={columns}
        rows={users}
        rowKey={(user) => user.user_id}
        isLoading={isPending && !needsBusiness}
        isRefreshing={isFetching}
        error={
          needsBusiness
            ? PICK_A_BUSINESS
            : error
              ? getApiErrorMessage(error, 'Could not load users.')
              : undefined
        }
        onRetry={needsBusiness ? undefined : () => void refetch()}
        filters={
          needsBusiness ? null : (
            <>
              <Select
                label="Filter by status"
                value={status}
                options={STATUS_OPTIONS}
                onChange={setStatus}
                className="w-[150px]"
              />
              <Select
                label="Filter by role"
                value={roleId}
                options={roleOptions}
                onChange={setRoleId}
                className="w-[160px]"
              />
            </>
          )
        }
        rowActions={(user) => (
          <RowActions
            actions={[
              { label: 'View user', icon: Eye, to: userPath(user.user_id) },
              {
                label: 'Edit user',
                icon: Pencil,
                to: userEditPath(user.user_id),
                hidden: !canEdit,
              },
              {
                label: 'Remove from business',
                icon: UserMinus,
                variant: 'destructive',
                // Not themselves, and an owner only for an owner (the API refuses both)
                hidden:
                  !canDelete ||
                  !canRemoveRow(user, caller.callerId, caller.mayGiveOwner),
                onClick: () => setUserToRemove(user),
              },
            ]}
          />
        )}
      />

      <ConfirmDialog
        open={userToRemove !== null}
        title="Remove this user?"
        description={
          userToRemove && (
            <>
              <strong>{userToRemove.full_name}</strong> loses access to this business
              and the roles they hold in it. Their account itself stays, along with
              any other business they belong to.
            </>
          )
        }
        confirmLabel="Remove user"
        isWorking={removeUser.isPending}
        onConfirm={() => void handleRemove()}
        onCancel={() => setUserToRemove(null)}
      />
    </>
  )
}
