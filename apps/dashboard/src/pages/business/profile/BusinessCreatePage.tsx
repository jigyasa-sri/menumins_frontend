import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useRegisterBusiness } from '@/api/businesses.queries'
import { NoAccess } from '@/components/common/NoAccess'
import { getApiErrorMessage } from '@/lib/api'
import { selectIsSuperAdmin, useAuthStore } from '@/store/auth.store'
import {
  BusinessForm,
  type BusinessFormValues,
} from '@/pages/business/profile/BusinessForm'
import {
  EMPTY_BUSINESS_VALUES,
  inputFromValues,
} from '@/pages/business/profile/businessFormValues'
import {
  BACK_TO_BUSINESSES,
  businessPath,
} from '@/pages/business/profile/business.routes'

/** Super admin only: registers a business together with its owner. */
export function BusinessCreatePage() {
  const isSuperAdmin = useAuthStore(selectIsSuperAdmin)
  const registerBusiness = useRegisterBusiness()
  const navigate = useNavigate()

  async function handleSubmit(values: BusinessFormValues) {
    try {
      const result = await registerBusiness.mutateAsync({
        ...inputFromValues(values),
        slug: values.slug,
        owner_name: values.owner_name,
        owner_email: values.owner_email,
        owner_mobile: values.owner_mobile,
      })
      const ownerNote = !result.email_sent
        ? 'The email could not be sent; the owner can use Forgot password.'
        : result.is_new_owner
          ? 'The owner has been emailed a link to set their password.'
          : 'The existing user is now the owner and keeps their password.'
      toast.success(`${values.business_name} registered`, { description: ownerNote })
      navigate(businessPath(result.business_id), { replace: true })
    } catch {
      // The message is read off the mutation below, so the form keeps what was typed
    }
  }

  if (!isSuperAdmin) return <NoAccess what="registering businesses" />

  return (
    <BusinessForm
      mode="create"
      isSuperAdmin
      backTo={BACK_TO_BUSINESSES}
      defaultValues={EMPTY_BUSINESS_VALUES}
      isSubmitting={registerBusiness.isPending}
      error={
        registerBusiness.error
          ? getApiErrorMessage(registerBusiness.error, 'Could not register this business.')
          : ''
      }
      onSubmit={(values) => void handleSubmit(values)}
    />
  )
}
