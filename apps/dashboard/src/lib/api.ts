import axios, { type InternalAxiosRequestConfig } from 'axios'

/** Backend origin; override per environment with VITE_API_BASE_URL. Paths carry /api/v1. */
const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8010'

export const api = axios.create({
  baseURL,
  // The session lives in httpOnly cookies, so every call has to send them.
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

/** Success with no payload, e.g. login and logout. */
export type ApiMessageResponse = {
  status: 'success'
  message: string
}

export type ApiSuccessResponse<T> = ApiMessageResponse & {
  data: T
  total_count?: number
}

/** Every error from the API has this one shape. */
export type ApiErrorResponse = {
  status: 'error'
  message: string
  status_code: number
}

/** A 401 here means bad credentials or a finished session, not a token worth renewing. */
const NO_RETRY_PATHS = [
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
  '/api/v1/auth/logout',
]

let onSessionExpired: (() => void) | null = null

/**
 * Called once the session cannot be renewed, so cached session state can be dropped.
 * The auth store registers itself here; keeping it a callback avoids an import cycle.
 */
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler
}

/** Shared between requests that hit 401 together, so the refresh token rotates once. */
let refreshing: Promise<unknown> | null = null

function refreshOnce() {
  refreshing ??= api
    .post('/api/v1/auth/refresh')
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

// The access cookie expires long before the session does, so a 401 is usually just
// an expired access token: renew it once and replay the request.
api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401) throw error

  const config = error.config as
    | (InternalAxiosRequestConfig & { retriedAfterRefresh?: boolean })
    | undefined
  if (!config || NO_RETRY_PATHS.includes(config.url ?? '')) throw error

  if (!config.retriedAfterRefresh) {
    config.retriedAfterRefresh = true
    try {
      await refreshOnce()
      return await api(config)
    } catch {
      // Fall through: the session is over
    }
  }
  onSessionExpired?.()
  throw error
})

/** The message the API sent, or a readable fallback when the request never got there. */
export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
) {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (!error.response) return 'Cannot reach the server. Please check your connection.'
    return error.response.data?.message ?? fallback
  }
  return fallback
}
