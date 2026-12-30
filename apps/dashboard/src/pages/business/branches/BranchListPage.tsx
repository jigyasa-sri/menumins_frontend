import { useMemo, useState } from 'react'
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  useBranchBusinessId,
  useBranches,
  useDeleteBranch,
} from '@/api/branches.queries'
import type { Branch } from '@/api/branches.types'
import { Badge } from '@/components/common/Badge'
import { ButtonLink } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { Select, type SelectItem } from '@/components/common/Select'
import { ListLayout, type ListColumn } from '@/components/list/ListLayout'
import { RowActions } from '@/components/list/RowActions'
import { EMPTY_VALUE } from '@/lib/format'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import {
  BRANCH_CREATE_PATH,
  branchEditPath,
  branchPath,
} from '@/pages/business/branches/branches.routes'

/** business_id 0 = All Businesses, where a branch's own business is worth a column. */
const ALL_BUSINESSES = 0

type StatusFilter = 'all' | 'active' | 'inactive'

const STATUS_OPTIONS: SelectItem<StatusFilter>[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function BranchListPage() {
  const { canView, can } = usePagePermission('BRANCHES')
  const businessId = useBranchBusinessId()
  const { data, isPending, isFetching, error, refetch } = useBranches()
  const deleteBranch = useDeleteBranch()

  const [status, setStatus] = useState<StatusFilter>('all')
  // The row being confirmed, so the dialog can name it even as the list refetches
  const [branchToDelete, setBranchToDelete] = useState<Branch | null>(null)

  const canEdit = can('UPDATE')
  const canDelete = can('DELETE')
  const showBusiness = businessId === ALL_BUSINESSES

  const branches = useMemo(() => {
    const all = data ?? []
    if (status === 'all') return all
    return all.filter((branch) => branch.is_active === (status === 'active'))
  }, [data, status])

  const columns = useMemo<ListColumn<Branch>[]>(() => {
    const list: ListColumn<Branch>[] = [
      {
        key: 'branch_name',
        header: 'Branch',
        sortValue: (branch) => branch.branch_name,
        searchValue: (branch) => `${branch.branch_name} ${branch.branch_code}`,
        cell: (branch) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{branch.branch_name}</span>
            <span className="text-[12px] text-muted-foreground">
              {branch.branch_code}
            </span>
          </div>
        ),
      },
      {
        key: 'business_name',
        header: 'Business',
        hideOnMobile: true,
        sortValue: (branch) => branch.business_name,
        searchValue: (branch) => branch.business_name,
        cell: (branch) => branch.business_name,
      },
      {
        key: 'city_name',
        header: 'Location',
        sortValue: (branch) => branch.city_name,
        searchValue: (branch) =>
          `${branch.city_name} ${branch.state_name} ${branch.address ?? ''} ${
            branch.pincode ?? ''
          }`,
        cell: (branch) => (
          <div className="flex flex-col gap-0.5">
            <span>{branch.city_name}</span>
            <span className="text-[12px] text-muted-foreground">
              {branch.state_name}
            </span>
          </div>
        ),
      },
      {
        key: 'contact_person',
        header: 'Contact',
        hideOnMobile: true,
        sortValue: (branch) => branch.contact_person,
        searchValue: (branch) =>
          `${branch.contact_person ?? ''} ${branch.contact_mobile ?? ''}`,
        cell: (branch) =>
          branch.contact_person || branch.contact_mobile ? (
            <div className="flex flex-col gap-0.5">
              <span>{branch.contact_person ?? EMPTY_VALUE}</span>
              <span className="text-[12px] text-muted-foreground">
                {branch.contact_mobile ?? EMPTY_VALUE}
              </span>
            </div>
          ) : (
            EMPTY_VALUE
          ),
      },
      {
        key: 'user_count',
        header: 'Users',
        align: 'right',
        width: 'w-[90px]',
        sortValue: (branch) => branch.user_count,
        cell: (branch) => branch.user_count,
      },
      {
        key: 'is_active',
        header: 'Status',
        width: 'w-[120px]',
        sortValue: (branch) => branch.is_active,
        cell: (branch) => (
          <Badge variant={branch.is_active ? 'success' : 'neutral'}>
            {branch.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ]
    // Within a single business every row would repeat the same name
    return showBusiness ? list : list.filter((column) => column.key !== 'business_name')
  }, [showBusiness])

  async function handleDelete() {
    if (!branchToDelete) return
    try {
      await deleteBranch.mutateAsync({
        branchId: branchToDelete.branch_id,
        businessId: branchToDelete.business_id,
      })
      toast.success(`${branchToDelete.branch_name} deleted`)
      setBranchToDelete(null)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete this branch.'))
    }
  }

  if (!canView) return <NoAccess what="the branches page" />

  const addButton = can('ADD') ? (
    <ButtonLink to={BRANCH_CREATE_PATH}>
      <Plus className="size-4" aria-hidden="true" />
      Add branch
    </ButtonLink>
  ) : null

  return (
    <>
      <ListLayout
        title="Branches"
        actions={addButton}
        emptyAction={addButton}
        emptyTitle="No branches yet"
        emptyDescription="Add a branch to start putting users and menus behind it."
        searchPlaceholder="Search branches..."
        columns={columns}
        rows={branches}
        rowKey={(branch) => branch.branch_id}
        isLoading={isPending}
        isRefreshing={isFetching}
        error={error ? getApiErrorMessage(error, 'Could not load branches.') : undefined}
        onRetry={() => void refetch()}
        filters={
          <Select
            label="Filter by status"
            value={status}
            options={STATUS_OPTIONS}
            onChange={setStatus}
            className="w-[150px]"
          />
        }
        rowActions={(branch) => (
          <RowActions
            actions={[
              { label: 'View branch', icon: Eye, to: branchPath(branch.branch_id) },
              {
                label: 'Edit branch',
                icon: Pencil,
                to: branchEditPath(branch.branch_id),
                hidden: !canEdit,
              },
              {
                label: 'Delete branch',
                icon: Trash2,
                variant: 'destructive',
                hidden: !canDelete,
                onClick: () => setBranchToDelete(branch),
              },
            ]}
          />
        )}
      />

      <ConfirmDialog
        open={branchToDelete !== null}
        title="Delete this branch?"
        description={
          branchToDelete && (
            <>
              <strong>{branchToDelete.branch_name}</strong> will be removed for good.
              {branchToDelete.user_count > 0 && (
                <>
                  {' '}
                  It has {branchToDelete.user_count}{' '}
                  {branchToDelete.user_count === 1 ? 'user' : 'users'} attached, so
                  this may be refused.
                </>
              )}
            </>
          )
        }
        confirmLabel="Delete branch"
        isWorking={deleteBranch.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setBranchToDelete(null)}
      />
    </>
  )
}
