import { NoAccess } from '@/components/common/NoAccess'
import {
  selectBusinessId,
  selectIsSuperAdmin,
  useAuthStore,
  usePagePermission,
} from '@/store/auth.store'
import { BusinessDetail } from '@/pages/business/profile/BusinessDetail'
import { BusinessListPage } from '@/pages/business/profile/BusinessListPage'

/** business_id 0 = All Businesses, which has no profile of its own. */
const ALL_BUSINESSES = 0

/**
 * Settings > Business Profile. A super admin looks after every business, so they get
 * the list; anyone else sees the profile of the business picked in the header.
 */
export function BusinessPage() {
  const { canView, can } = usePagePermission('BUSINESS')
  const isSuperAdmin = useAuthStore(selectIsSuperAdmin)
  const businessId = useAuthStore(selectBusinessId)

  if (!canView) return <NoAccess what="the business profile" />
  if (isSuperAdmin) return <BusinessListPage />

  return (
    <BusinessDetail
      businessId={businessId === ALL_BUSINESSES ? null : businessId}
      canEdit={can('UPDATE')}
    />
  )
}
