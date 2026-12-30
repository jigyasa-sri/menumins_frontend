import { useParams } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { useBranch } from '@/api/branches.queries'
import { Badge } from '@/components/common/Badge'
import { ButtonLink } from '@/components/common/Button'
import { NoAccess } from '@/components/common/NoAccess'
import { DetailLayout, type DetailItem } from '@/components/detail/DetailLayout'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE, formatDateTime } from '@/lib/format'
import { usePagePermission } from '@/store/auth.store'
import {
  BACK_TO_BRANCHES,
  branchEditPath,
} from '@/pages/business/branches/branches.routes'

export function BranchShowPage() {
  const { branchId: branchIdParam } = useParams()
  const branchId = Number(branchIdParam)
  const { canView, can } = usePagePermission('BRANCHES')
  const { data: branch, isPending, error, refetch } = useBranch(branchId)

  if (!canView) return <NoAccess what="the branches page" />

  const items: DetailItem[] = branch
    ? [
        { label: 'Branch name', value: branch.branch_name },
        { label: 'Branch code', value: branch.branch_code },
        { label: 'Business', value: branch.business_name },
        { label: 'Address', value: branch.address ?? EMPTY_VALUE, wide: true },
        { label: 'City', value: branch.city_name },
        { label: 'State', value: branch.state_name },
        { label: 'Pincode', value: branch.pincode ?? EMPTY_VALUE },
        { label: 'Contact person', value: branch.contact_person ?? EMPTY_VALUE },
        { label: 'Contact mobile', value: branch.contact_mobile ?? EMPTY_VALUE },
        {
          label: 'Status',
          value: (
            <Badge variant={branch.is_active ? 'success' : 'neutral'}>
              {branch.is_active ? 'Active' : 'Inactive'}
            </Badge>
          ),
        },
        { label: 'Users at this branch', value: branch.user_count },
        { label: 'Created', value: formatDateTime(branch.created_on) },
        {
          label: 'Last modified',
          value: branch.modify_on ? formatDateTime(branch.modify_on) : EMPTY_VALUE,
        },
      ]
    : []

  return (
    <DetailLayout
      title={branch?.branch_name ?? 'Branch'}
      description={branch ? `${branch.city_name}, ${branch.state_name}` : undefined}
      backTo={BACK_TO_BRANCHES}
      actions={
        branch &&
        can('UPDATE') && (
          <ButtonLink to={branchEditPath(branch.branch_id)} variant="secondary">
            <Pencil className="size-4" aria-hidden="true" />
            Edit branch
          </ButtonLink>
        )
      }
      items={items}
      isLoading={isPending}
      error={error ? getApiErrorMessage(error, 'Could not load this branch.') : undefined}
      onRetry={() => void refetch()}
    />
  )
}
