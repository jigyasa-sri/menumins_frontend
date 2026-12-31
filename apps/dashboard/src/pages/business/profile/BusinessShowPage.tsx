import { useParams } from 'react-router-dom'
import { NoAccess } from '@/components/common/NoAccess'
import { selectIsSuperAdmin, useAuthStore, usePagePermission } from '@/store/auth.store'
import {
  BACK_TO_BUSINESSES,
  BACK_TO_PROFILE,
} from '@/pages/business/profile/business.routes'
import { BusinessDetail } from '@/pages/business/profile/BusinessDetail'

/** One business by id: the super admin's detail screen (others land on the profile). */
export function BusinessShowPage() {
  const { businessId: businessIdParam } = useParams()
  const businessId = Number(businessIdParam)
  const { canView, can } = usePagePermission('BUSINESS')
  const isSuperAdmin = useAuthStore(selectIsSuperAdmin)

  if (!canView) return <NoAccess what="the business profile" />

  return (
    <BusinessDetail
      businessId={Number.isInteger(businessId) ? businessId : null}
      backTo={isSuperAdmin ? BACK_TO_BUSINESSES : BACK_TO_PROFILE}
      canEdit={can('UPDATE')}
    />
  )
}
