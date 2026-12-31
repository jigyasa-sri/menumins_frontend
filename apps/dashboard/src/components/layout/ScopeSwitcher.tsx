import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Loader2, Store } from 'lucide-react'
import { toast } from 'sonner'
import { getBranchOptions } from '@/api/branches'
import { branchKeys } from '@/api/branches.queries'
import { useBusinesses } from '@/api/businesses.queries'
import { Select, type SelectItem } from '@/components/common/Select'
import { getApiErrorMessage } from '@/lib/api'
import { selectIsSuperAdmin, useAuthStore } from '@/store/auth.store'

/** business_id / branch_id 0: a super admin's "All Businesses" / "All Branches". */
const ALL_ID = 0

/** A name in the header when there is nothing to choose between. */
function ScopeName({ icon, name }: { icon: ReactNode; name: string }) {
  return (
    <span className="flex h-10 min-w-0 items-center gap-2 px-1 text-[14px] font-semibold">
      {icon}
      <span className="truncate">{name}</span>
    </span>
  )
}

/**
 * The business and branch every scoped request is sent for. One to choose from
 * shows as a name; more than one as a dropdown. A super admin gets "All
 * Businesses" plus every business, and a business's branches once one is picked.
 */
export function ScopeSwitcher() {
  const isSuperAdmin = useAuthStore(selectIsSuperAdmin)
  const current = useAuthStore((state) => state.current)
  const sessionBusinesses = useAuthStore((state) => state.businesses)
  const pages = useAuthStore((state) => state.pages)
  const switchBusiness = useAuthStore((state) => state.switchBusiness)
  const switchBranch = useAuthStore((state) => state.switchBranch)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [isSwitching, setIsSwitching] = useState(false)

  const businessId = current?.business_id ?? null
  const branchId = current?.branch_id ?? null

  const allBusinesses = useBusinesses(isSuperAdmin)
  // A super admin has no branches in the session, so they come from the API
  const superBranches = useQuery({
    queryKey: branchKeys.options(businessId),
    queryFn: () => getBranchOptions(businessId as number),
    enabled: isSuperAdmin && businessId !== null && businessId !== ALL_ID,
  })

  const businessOptions = useMemo<SelectItem<number>[]>(() => {
    if (!isSuperAdmin) {
      return sessionBusinesses.map((business) => ({
        value: business.business_id,
        label: business.business_name,
      }))
    }
    return [
      { value: ALL_ID, label: 'All Businesses' },
      ...(allBusinesses.data ?? []).map((business) => ({
        value: business.business_id,
        label:
          business.status_code === 'CLOSED'
            ? `${business.business_name} (Closed)`
            : business.business_name,
      })),
    ]
  }, [isSuperAdmin, sessionBusinesses, allBusinesses.data])

  const branchOptions = useMemo<SelectItem<number>[]>(() => {
    if (isSuperAdmin) {
      if (businessId === ALL_ID) return [{ value: ALL_ID, label: 'All Branches' }]
      return (superBranches.data ?? []).map((branch) => ({
        value: branch.branch_id,
        label: branch.branch_name,
      }))
    }
    const business = sessionBusinesses.find((item) => item.business_id === businessId)
    return (business?.branches ?? []).map((branch) => ({
      value: branch.branch_id,
      label: branch.branch_name,
    }))
  }, [isSuperAdmin, businessId, superBranches.data, sessionBusinesses])

  // A super admin's branch is only known once that business's branches arrive
  const firstBranchId = branchOptions[0]?.value ?? null
  useEffect(() => {
    if (!isSuperAdmin || businessId === ALL_ID || branchId !== null) return
    if (firstBranchId !== null) switchBranch(firstBranchId)
  }, [isSuperAdmin, businessId, branchId, firstBranchId, switchBranch])

  // Once the business has changed, a page the new one does not give falls back
  // home. The store swaps business and permissions together, so they agree here.
  const shownBusinessId = useRef(businessId)
  useEffect(() => {
    if (shownBusinessId.current === businessId) return
    shownBusinessId.current = businessId
    if (pathname === '/') return
    const path = pathname.toLowerCase()
    const allowed = Object.values(pages).some((page) => {
      const url = page.page_url?.toLowerCase()
      return url ? path === url || path.startsWith(`${url}/`) : false
    })
    if (!allowed) navigate('/', { replace: true })
  }, [businessId, pages, pathname, navigate])

  async function handleBusinessChange(nextId: number) {
    if (nextId === businessId) return
    setIsSwitching(true)
    try {
      await switchBusiness(nextId)
      // Every cached list belongs to the old business; refetch what is on screen
      await queryClient.invalidateQueries()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not switch the business.'))
    } finally {
      setIsSwitching(false)
    }
  }

  function handleBranchChange(nextId: number) {
    if (nextId === branchId) return
    switchBranch(nextId)
    void queryClient.invalidateQueries()
  }

  if (businessOptions.length === 0) return null

  const businessName =
    businessOptions.find((option) => option.value === businessId)?.label ?? ''
  const branchName = branchOptions.find((option) => option.value === branchId)?.label

  const businessIcon = isSwitching ? (
    <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
  ) : (
    <Building2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
  )
  const branchIcon = (
    <Store className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
  )

  return (
    <div className="flex min-w-0 items-center gap-2">
      {businessOptions.length > 1 ? (
        <div className="flex min-w-0 items-center gap-1.5">
          {businessIcon}
          <Select
            label="Business"
            size="sm"
            value={businessId ?? ALL_ID}
            options={businessOptions}
            onChange={(value) => void handleBusinessChange(value)}
            disabled={isSwitching}
            placeholder="Select a business"
            className="w-[200px] max-w-[40vw]"
          />
        </div>
      ) : (
        <ScopeName icon={businessIcon} name={businessName} />
      )}

      {branchOptions.length > 1 ? (
        <div className="flex min-w-0 items-center gap-1.5">
          {branchIcon}
          <Select
            label="Branch"
            size="sm"
            value={branchId ?? branchOptions[0].value}
            options={branchOptions}
            onChange={handleBranchChange}
            disabled={isSwitching}
            className="w-[170px] max-w-[30vw]"
          />
        </div>
      ) : (
        branchName && (
          <span className="hidden sm:flex">
            <ScopeName icon={branchIcon} name={branchName} />
          </span>
        )
      )}
    </div>
  )
}
