import {
  useAuthStore,
  selectIsSuperAdmin,
  selectBusinessId,
} from '@/store/auth.store'
import { OWNER_CODE } from '@/pages/admin/users/userAccess'

/** Who is working on the users screens: their id, and super admin / owner here. */
export function useCaller() {
  const callerId = useAuthStore((state) => state.user?.user_id ?? null)
  const isSuperAdmin = useAuthStore(selectIsSuperAdmin)
  const businessId = useAuthStore(selectBusinessId)
  const callerIsOwner = useAuthStore((state) =>
    Boolean(
      state.businesses
        .find((business) => business.business_id === businessId)
        ?.roles.some((role) => role.role_code === OWNER_CODE),
    ),
  )
  return {
    callerId,
    isSuperAdmin,
    callerIsOwner,
    mayGiveOwner: isSuperAdmin || callerIsOwner,
  }
}
