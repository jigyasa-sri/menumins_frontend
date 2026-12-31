import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Ban } from 'lucide-react'
import { toast } from 'sonner'
import {
  useBusiness,
  useCloseBusiness,
  useUpdateBusiness,
} from '@/api/businesses.queries'
import { Button } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { FormLayout } from '@/components/form/FormLayout'
import { ReadOnlyField } from '@/components/form/fields'
import { getApiErrorMessage } from '@/lib/api'
import { selectIsSuperAdmin, useAuthStore, usePagePermission } from '@/store/auth.store'
import {
  BusinessForm,
  type BusinessFormValues,
} from '@/pages/business/profile/BusinessForm'
import {
  inputFromValues,
  valuesFromBusiness,
} from '@/pages/business/profile/businessFormValues'
import {
  BACK_TO_BUSINESSES,
  BACK_TO_PROFILE,
  BUSINESS_PATH,
  businessPath,
} from '@/pages/business/profile/business.routes'

export function BusinessEditPage() {
  const { businessId: businessIdParam } = useParams()
  const businessId = Number(businessIdParam)
  const { canView, can } = usePagePermission('BUSINESS')
  const isSuperAdmin = useAuthStore(selectIsSuperAdmin)
  const { data: business, isPending, error, refetch } = useBusiness(
    Number.isInteger(businessId) ? businessId : null,
  )
  const updateBusiness = useUpdateBusiness(businessId)
  const closeBusiness = useCloseBusiness()
  const navigate = useNavigate()

  const [confirmingClose, setConfirmingClose] = useState(false)

  // A super admin goes back to the business; an owner to their profile
  const backTo = isSuperAdmin ? BACK_TO_BUSINESSES : BACK_TO_PROFILE
  const doneTo = isSuperAdmin ? businessPath(businessId) : BUSINESS_PATH

  async function handleSubmit(values: BusinessFormValues) {
    try {
      await updateBusiness.mutateAsync({
        input: inputFromValues(values),
        asSuperAdmin: isSuperAdmin,
        statusId: isSuperAdmin ? Number(values.status_id) : undefined,
      })
      toast.success(`${business?.business_name ?? 'Business'} updated`)
      navigate(doneTo)
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  async function handleClose() {
    if (!business) return
    try {
      await closeBusiness.mutateAsync(business.business_id)
      toast.success(`${business.business_name} closed`)
      navigate(BUSINESS_PATH, { replace: true })
    } catch (err) {
      setConfirmingClose(false)
      toast.error(getApiErrorMessage(err, 'Could not close this business.'))
    }
  }

  if (!canView || !can('UPDATE')) return <NoAccess what="editing the business profile" />

  // Nothing to prefill yet, so the shell stands in for the fields
  if (isPending || error || !business) {
    return (
      <FormLayout
        title="Edit business profile"
        backTo={backTo}
        cancelTo={backTo.to}
        isLoading={isPending}
        loadError={
          error ? getApiErrorMessage(error, 'Could not load this business.') : undefined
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
      <BusinessForm
        // A fresh form per business, so switching records never keeps old values
        key={business.business_id}
        mode="edit"
        isSuperAdmin={isSuperAdmin}
        backTo={backTo}
        defaultValues={valuesFromBusiness(business)}
        isSubmitting={updateBusiness.isPending}
        error={
          updateBusiness.error
            ? getApiErrorMessage(updateBusiness.error, 'Could not save this business.')
            : ''
        }
        onSubmit={(values) => void handleSubmit(values)}
        details={<ReadOnlyField label="Menu link" value={business.slug} />}
        footerStart={
          isSuperAdmin &&
          business.status_code !== 'CLOSED' && (
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => setConfirmingClose(true)}
            >
              <Ban className="size-4" aria-hidden="true" />
              Close business
            </Button>
          )
        }
      />

      <ConfirmDialog
        open={confirmingClose}
        title="Close this business?"
        description={
          <>
            <strong>{business.business_name}</strong> will be marked Closed. Nothing
            is deleted, and you can set it back to Active from this screen.
          </>
        }
        confirmLabel="Close business"
        isWorking={closeBusiness.isPending}
        onConfirm={() => void handleClose()}
        onCancel={() => setConfirmingClose(false)}
      />
    </>
  )
}
