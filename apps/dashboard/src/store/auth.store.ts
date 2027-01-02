import { useMemo } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { getCommonDetails, getPermissions, logout } from '@/api/auth'
import {
  SUPERADMIN_USER_TYPE_ID,
  type AuthUser,
  type Business,
  type CommonDetails,
  type CurrentScope,
  type MenuModule,
  type MenuPage,
  type Permissions,
} from '@/api/auth.types'
import { getApiErrorMessage, setSessionExpiredHandler } from '@/lib/api'

/**
 * - idle:    nothing loaded, the user has not logged in on this tab
 * - loading: common-details / permissions in flight
 * - ready:   details are loaded and usable
 * - expired: the API rejected us, so whatever was stored is gone
 */
export type SessionStatus = 'idle' | 'loading' | 'ready' | 'expired'

type AuthState = {
  status: SessionStatus
  /** Why the last load failed; empty while things are fine. */
  error: string
  user: AuthUser | null
  current: CurrentScope | null
  businesses: Business[]
  /** module > sub module > page tree, for the menu. */
  modules: MenuModule[]
  /** The same pages keyed by page_code, for permission checks. */
  pages: Record<string, MenuPage>
  /** Loads common-details, settles the business / branch, then its permissions. */
  loadSession: () => Promise<void>
  /**
   * Moves the session to another business from the header: its permissions are
   * loaded first, so the sidebar never shows one business's pages in another.
   * The branch defaults to the user's first one there.
   */
  switchBusiness: (businessId: number) => Promise<void>
  /** Picks a branch inside the current business; nothing else changes. */
  switchBranch: (branchId: number | null) => void
  /** Drops everything. `expired` marks a session the API no longer accepts. */
  clearSession: (reason?: 'expired') => void
  /** Logs out server side, then clears. Never throws. */
  signOut: () => Promise<void>
}

/** Shared by everything that asks to load at once, so the two calls go out once. */
let inFlightLoad: Promise<void> | null = null

const emptySession = {
  user: null,
  current: null,
  businesses: [],
  modules: [],
  pages: {},
} satisfies Partial<AuthState>

type SetState = (
  partial: Partial<AuthState> | ((state: AuthState) => Partial<AuthState>),
) => void
type GetState = () => AuthState

/** business_id / branch_id 0: a super admin's "All Businesses" / "All Branches". */
const ALL_ID = 0

/** The first branch the user has in a business, or null when they have none. */
function firstBranchOf(businesses: Business[], businessId: number | null) {
  const business = businesses.find((item) => item.business_id === businessId)
  return business?.branches[0]?.branch_id ?? null
}

/**
 * The business / branch to work in after a load. A reload in the same tab keeps
 * what was picked; a fresh login takes the session's own business when it has one,
 * else the first. A super admin's businesses are not in the session (it lists only
 * "All Businesses"), so whatever they picked stands and a login starts at All.
 */
function settleScope(
  details: CommonDetails,
  previous: CurrentScope | null,
): CurrentScope {
  const isSuperAdmin = details.user.user_type_id === SUPERADMIN_USER_TYPE_ID
  if (isSuperAdmin) {
    return previous && previous.business_id !== null
      ? previous
      : { business_id: ALL_ID, branch_id: ALL_ID }
  }

  const businesses = details.businesses
  const has = (id: number | null | undefined) =>
    businesses.some((business) => business.business_id === id)
  const businessId = has(previous?.business_id)
    ? (previous?.business_id ?? null)
    : has(details.current.business_id)
      ? details.current.business_id
      : (businesses[0]?.business_id ?? null)

  const branches =
    businesses.find((business) => business.business_id === businessId)?.branches ?? []
  const hasBranch = (id: number | null | undefined) =>
    branches.some((branch) => branch.branch_id === id)
  const keptBranch =
    previous?.business_id === businessId && hasBranch(previous?.branch_id)
      ? (previous?.branch_id ?? null)
      : null
  const branchId =
    keptBranch ??
    (hasBranch(details.current.branch_id) ? details.current.branch_id : null) ??
    firstBranchOf(businesses, businessId)

  return { business_id: businessId, branch_id: branchId }
}

/** Permissions as the store keeps them: the menu tree and the pages by code. */
function permissionState(permissions: Permissions) {
  return {
    modules: permissions.module_list,
    pages: Object.fromEntries(
      permissions.page_list.map((page) => [page.page_code, page]),
    ),
  }
}

async function runLoad(set: SetState, get: GetState): Promise<void> {
  set({ status: 'loading', error: '' })
  try {
    const details = await getCommonDetails()
    // The pick from before a reload only counts for the same user
    const before = get()
    const previous = before.user?.user_id === details.user.user_id ? before.current : null
    const current = settleScope(details, previous)
    // Permissions depend on the business, so they wait for it to be settled
    const permissions = await getPermissions(current.business_id)
    set({
      status: 'ready',
      error: '',
      user: details.user,
      current,
      businesses: details.businesses,
      ...permissionState(permissions),
    })
  } catch (err) {
    // A 401 has already gone through clearSession('expired'); anything else
    // (network, 500) is not an expiry, so it falls back to a plain failure.
    set((state) =>
      state.status === 'expired'
        ? state
        : {
            status: 'idle',
            error: getApiErrorMessage(err, 'Could not load your account details.'),
            ...emptySession,
          },
    )
    throw err
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      status: 'idle',
      error: '',
      ...emptySession,

      loadSession: () => {
        inFlightLoad ??= runLoad(set, get).finally(() => {
          inFlightLoad = null
        })
        return inFlightLoad
      },

      switchBusiness: async (businessId) => {
        const { current, businesses, user } = get()
        if (current?.business_id === businessId) return
        const permissions = await getPermissions(businessId)
        const isSuperAdmin = user?.user_type_id === SUPERADMIN_USER_TYPE_ID
        set({
          current: {
            business_id: businessId,
            // A super admin's branches come from the API once a business is picked
            branch_id: isSuperAdmin
              ? businessId === ALL_ID
                ? ALL_ID
                : null
              : firstBranchOf(businesses, businessId),
          },
          ...permissionState(permissions),
        })
      },

      switchBranch: (branchId) =>
        set((state) =>
          state.current ? { current: { ...state.current, branch_id: branchId } } : state,
        ),

      clearSession: (reason) =>
        set({
          status: reason === 'expired' ? 'expired' : 'idle',
          error: reason === 'expired' ? 'Your session has expired. Please sign in again.' : '',
          ...emptySession,
        }),

      signOut: async () => {
        try {
          await logout()
        } catch {
          // Already logged out or the API is unreachable; the local session goes either way
        }
        set({ status: 'idle', error: '', ...emptySession })
      },
    }),
    {
      name: 'menumins-auth',
      // The session lives in httpOnly cookies we cannot read, so this is only a cache:
      // sessionStorage keeps it across a reload and drops it when the tab closes.
      storage: createJSONStorage(() => sessionStorage),
      // Actions and transient flags are not worth storing
      partialize: ({ user, current, businesses, modules, pages }) => ({
        user,
        current,
        businesses,
        modules,
        pages,
      }),
      // Cached details mean we were logged in, so come back as `ready` rather than
      // restoring a stale `loading` / `expired`. A 401 will clear it soon enough.
      merge: (persisted, current) => {
        const saved = persisted as Partial<AuthState> | undefined
        return {
          ...current,
          ...saved,
          status: saved?.user ? 'ready' : 'idle',
          error: '',
        }
      },
    },
  ),
)

// Once the API gives up on the session, the cached details must not outlive it.
setSessionExpiredHandler(() => useAuthStore.getState().clearSession('expired'))

export const selectIsAuthenticated = (state: AuthState) => state.user !== null

export const selectIsSuperAdmin = (state: AuthState) =>
  state.user?.user_type_id === SUPERADMIN_USER_TYPE_ID

/**
 * The business every scoped request sends as `business_id`: the one picked in the
 * header. 0 is "All Businesses", which a super admin works in; null means the
 * session has not settled on one yet, so a request would be rejected.
 */
export const selectBusinessId = (state: AuthState) =>
  state.current?.business_id ?? null

/**
 * The branch every branch-level request (menu, orders ...) sends as `branch_id`.
 * 0 is "All Branches" (super admin in All Businesses); null means none picked.
 */
export const selectBranchId = (state: AuthState) => state.current?.branch_id ?? null

/** The page the user has access to, or undefined when they have none. */
export const selectPage = (pageCode: string) => (state: AuthState) =>
  state.pages[pageCode]

/**
 * Businesses a record can actually be filed under, i.e. without the pseudo
 * "All Businesses" (0) a super admin also gets in the header.
 */
export function useSelectableBusinesses() {
  const businesses = useAuthStore((state) => state.businesses)

  return useMemo(
    () => businesses.filter((business) => business.business_id > 0),
    [businesses],
  )
}

export type PagePermission = {
  page: MenuPage | null
  /** The page is in the user's permissions at all. */
  canView: boolean
  /** Action codes allowed on the page, e.g. ['VIEW', 'CREATE']. */
  actions: string[]
  /** Whether one action is allowed, e.g. can('DELETE'). */
  can: (actionCode: string) => boolean
}

/**
 * What the user may do on one page.
 *
 *   const { canView, can } = usePagePermission('MENU_ITEMS')
 *   if (!canView) return <NoAccess />
 *   {can('CREATE') && <AddItemButton />}
 */
export function usePagePermission(pageCode: string): PagePermission {
  // Selecting the stored page keeps the snapshot stable; the object is built after
  const page = useAuthStore(selectPage(pageCode))
  const isSuperAdmin = useAuthStore(selectIsSuperAdmin)

  return useMemo(() => {
    const actions = page?.action_list.map((action) => action.code) ?? []
    // Mirrors PermissionGuard, which lets a super admin past every page and action
    // check: their permissions list is not what decides what they may do.
    if (isSuperAdmin) {
      return { page: page ?? null, canView: true, actions, can: () => true }
    }
    return {
      page: page ?? null,
      canView: page !== undefined,
      actions,
      can: (actionCode: string) => actions.includes(actionCode),
    }
  }, [page, isSuperAdmin])
}
