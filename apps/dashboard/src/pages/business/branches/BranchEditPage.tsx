import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useBranch, useDeleteBranch, useUpdateBranch } from '@/api/branches.queries'
import type { BranchInput } from '@/api/branches.types'
import { Button } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { ReadOnlyField } from '@/components/form/fields'
import { getApiErrorMessage } from '@/lib/api'
import { usePagePermission } from '@/store/auth.store'
import { BranchForm } from '@/pages/business/branches/BranchForm'
import {
  BACK_TO_BRANCHES,
  BRANCHES_PATH,
} from '@/pages/business/branches/branches.routes'

export function BranchEditPage() {
  const { branchId: branchIdParam } = useParams()
  const branchId = Number(branchIdParam)
  const { canView, can } = usePagePermission('BRANCHES')
  const { data: branch, isPending, error, refetch } = useBranch(branchId)
  const updateBranch = useUpdateBranch(branchId)
  const deleteBranch = useDeleteBranch()
  const navigate = useNavigate()

  const [confirmingDelete, setConfirmingDelete] = useState(false)

  async function handleSubmit(input: BranchInput) {
    try {
      await updateBranch.mutateAsync(input)
      toast.success(`${input.branch_name} updated`)
      navigate(BRANCHES_PATH)
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  async function handleDelete() {
    if (!branch) return
    try {
      await deleteBranch.mutateAsync({
        branchId: branch.branch_id,
        businessId: branch.business_id,
      })
      toast.success(`${branch.branch_name} deleted`)
      navigate(BRANCHES_PATH, { replace: true })
    } catch (err) {
      setConfirmingDelete(false)
      toast.error(getApiErrorMessage(err, 'Could not delete this branch.'))
    }
  }

  if (!canView || !can('UPDATE')) return <NoAccess what="editing branches" />

  // Nothing to prefill yet, so the shell stands in for the fields
  if (isPending || error || !branch) {
    return (
      <FormLayout
        title="Edit branch"
        backTo={BACK_TO_BRANCHES}
        cancelTo={BRANCHES_PATH}
        isLoading={isPending}
        loadError={
          error ? getApiErrorMessage(error, 'Could not load this branch.') : undefined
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
      <BranchForm
        mode="edit"
        lockBusiness
        businesses={[
          { business_id: branch.business_id, business_name: branch.business_name },
        ]}
        defaultValues={{
          business_id: String(branch.business_id),
          branch_name: branch.branch_name,
          branch_code: branch.branch_code,
          address: branch.address ?? '',
          pincode: branch.pincode ?? '',
          contact_person: branch.contact_person ?? '',
          contact_mobile: branch.contact_mobile ?? '',
          is_active: branch.is_active,
        }}
        isSubmitting={updateBranch.isPending}
        error={
          updateBranch.error
            ? getApiErrorMessage(updateBranch.error, 'Could not save this branch.')
            : ''
        }
        onSubmit={(input) => void handleSubmit(input)}
        details={
          <>
            <ReadOnlyField label="Branch code" value={branch.branch_code} />
            {/* State and city come from the business and have no picker yet */}
            <ReadOnlyField
              label="City"
              value={`${branch.city_name}, ${branch.state_name}`}
            />
          </>
        }
        footerStart={
          can('DELETE') && (
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete branch
            </Button>
          )
        }
      />

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this branch?"
        description={
          <>
            <strong>{branch.branch_name}</strong> will be removed for good.
            {branch.user_count > 0 && (
              <>
                {' '}
                It has {branch.user_count}{' '}
                {branch.user_count === 1 ? 'user' : 'users'} attached, so this may be
                refused.
              </>
            )}
          </>
        }
        confirmLabel="Delete branch"
        isWorking={deleteBranch.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </>
  )
}
