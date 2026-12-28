import { api, type ApiMessageResponse, type ApiSuccessResponse } from '@/lib/api'
import type { CommonDetails, Permissions } from '@/api/auth.types'

export type LoginPayload = {
  /** Email or mobile number. */
  loginId: string
  password: string
}

/** The API wants the password base64 encoded; btoa alone throws on non-ASCII. */
function encodePassword(password: string) {
  let binary = ''
  for (const byte of new TextEncoder().encode(password)) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
}

/**
 * Logs in and lets the browser keep the access / refresh cookies the API sets.
 * Throws on bad credentials, a disabled account or a locked one; the thrown
 * error carries the message to show, read it with getApiErrorMessage.
 */
export async function login({ loginId, password }: LoginPayload) {
  const { data } = await api.post<ApiMessageResponse>('/api/v1/auth/login', {
    login_id: loginId.trim(),
    password: encodePassword(password),
  })
  return data
}

/** The logged-in user, the business / branch of this session, and the businesses they can open. */
export async function getCommonDetails() {
  const { data } = await api.post<ApiSuccessResponse<CommonDetails>>(
    '/api/v1/auth/common-details',
  )
  return data.data
}

/**
 * Pages the user can open in the session's business, each with its allowed actions.
 * Scoped by the business in the access token, never by anything the client sends.
 */
export async function getPermissions() {
  const { data } = await api.post<ApiSuccessResponse<Permissions>>(
    '/api/v1/auth/permissions',
  )
  return data.data
}

/** Ends the session server side; the API clears both cookies. */
export async function logout() {
  const { data } = await api.post<ApiMessageResponse>('/api/v1/auth/logout')
  return data
}

/** Swaps the refresh cookie for a new access cookie. Throws once the session is over. */
export async function refreshSession() {
  const { data } = await api.post<ApiMessageResponse>('/api/v1/auth/refresh')
  return data
}
