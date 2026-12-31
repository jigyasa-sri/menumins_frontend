import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useBranchBusinessId, useCreateBranch } from '@/api/branches.queries'
import type { BranchInput } from '@/api/branches.types'
import { useFilableBusinesses } from '@/api/businesses.queries'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { BranchForm } from '@/pages/business/branches/BranchForm'
import {
  BACK_TO_BRANCHES,
  branchPath,
} from '@/pages/business/branches/branches.routes'

/** business_id 0 = All Businesses: no single business to file the new branch under. */
const ALL_BUSINESSES = 0

export function BranchCreatePage() {
  const { canView, can } = usePagePermission('BRANCHES')
  const businessId = useBranchBusinessId()
  const createBranch = useCreateBranch()
  const navigate = useNavigate()

  // Working in one business fixes it; in "All Businesses" the user picks
  const fixedBusinessId =
    businessId !== null && businessId !== ALL_BUSINESSES ? businessId : null
  const filable = useFilableBusinesses(fixedBusinessId)
  const businesses = filable.businesses
  const onlyBusinessId = businesses.length === 1 ? businesses[0].business_id : null
  const presetBusinessId = fixedBusinessId ?? onlyBusinessId

  async function handleSubmit(input: BranchInput) {
    try {
      const branchId = await createBranch.mutateAsync(input)
      toast.success(`${input.branch_name} created`)
      navigate(branchPath(branchId), { replace: true })
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  if (!canView || !can('ADD')) return <NoAccess what="creating branches" />

  // The form takes its preset business once, so it waits for the list
  if (filable.isPending || filable.error) {
    return (
      <FormLayout
        title="Add branch"
        backTo={BACK_TO_BRANCHES}
        cancelTo={BACK_TO_BRANCHES.to}
        isLoading={filable.isPending}
        loadError={
          filable.error
            ? getApiErrorMessage(filable.error, 'Could not load businesses.')
            : undefined
        }
        onRetry={() => void filable.refetch()}
        submitDisabled
        onSubmit={(event) => event.preventDefault()}
      >
        {null}
      </FormLayout>
    )
  }

  return (
    <BranchForm
      mode="create"
      businesses={businesses}
      lockBusiness={fixedBusinessId !== null}
      defaultValues={{
        business_id: presetBusinessId === null ? '' : String(presetBusinessId),
        branch_name: '',
        branch_code: '',
        address: '',
        pincode: '',
        contact_person: '',
        contact_mobile: '',
        is_active: true,
      }}
      isSubmitting={createBranch.isPending}
      error={
        createBranch.error
          ? getApiErrorMessage(createBranch.error, 'Could not create this branch.')
          : ''
      }
      onSubmit={(input) => void handleSubmit(input)}
    />
  )
}
