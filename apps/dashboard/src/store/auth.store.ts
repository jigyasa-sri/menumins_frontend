import { useMemo } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { getCommonDetails, getPermissions, logout } from '@/api/auth'
import {
  SUPERADMIN_USER_TYPE_ID,
  type AuthUser,
  type Business,
  type CurrentScope,
  type MenuModule,
  type MenuPage,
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
  /** Loads common-details and permissions together. Call right after logging in. */
  loadSession: () => Promise<void>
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

async function runLoad(set: SetState): Promise<void> {
  set({ status: 'loading', error: '' })
  try {
    // Independent endpoints, so they go out together rather than one after the other
    const [details, permissions] = await Promise.all([
      getCommonDetails(),
      getPermissions(),
    ])
    set({
      status: 'ready',
      error: '',
      user: details.user,
      current: details.current,
      businesses: details.businesses,
      modules: permissions.module_list,
      pages: Object.fromEntries(
        permissions.page_list.map((page) => [page.page_code, page]),
      ),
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
    (set) => ({
      status: 'idle',
      error: '',
      ...emptySession,

      loadSession: () => {
        inFlightLoad ??= runLoad(set).finally(() => {
          inFlightLoad = null
        })
        return inFlightLoad
      },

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
