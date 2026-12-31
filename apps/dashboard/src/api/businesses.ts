import type {
  BusinessInput,
  BusinessRecord,
  BusinessRegistered,
  BusinessRegisterInput,
} from '@/api/businesses.types'
import { INSUPD_ACTION, LIST_ACTION } from '@/lib/action-types'
import { api, type ApiMessageResponse, type ApiSuccessResponse } from '@/lib/api'

/** Reads: list and detail, told apart by action_type. */
const LIST_URL = '/api/v1/businesses/business'
/** Writes: register, update and close, told apart by action_type. */
const INSUPD_URL = '/api/v1/businesses/business-insupd'

/**
 * The list endpoint pages server side. The screen sorts, searches and pages through
 * the rows it holds, so it asks for one full page of the API's largest size.
 */
const PAGE_LIMIT = 500

/** Every business the user can see: all of them for a super admin. */
export async function getBusinesses() {
  const { data } = await api.post<ApiSuccessResponse<BusinessRecord[]>>(LIST_URL, {
    action_type: LIST_ACTION.LIST,
    limit: PAGE_LIMIT,
    offset: 0,
  })
  return data.data
}

/** One business. Throws 404 when it is not one the user can see. */
export async function getBusiness(businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<BusinessRecord>>(LIST_URL, {
    action_type: LIST_ACTION.DETAIL,
    business_id: businessId,
  })
  return data.data
}

/**
 * Super admin only. Creates the business with its main branch, settings, Owner role
 * and owner in one go. A blank slug lets the API make one from the name.
 */
export async function registerBusiness(input: BusinessRegisterInput) {
  const { slug, ...rest } = input
  const { data } = await api.post<ApiSuccessResponse<BusinessRegistered>>(
    INSUPD_URL,
    {
      action_type: INSUPD_ACTION.INSERT,
      ...rest,
      ...(slug ? { slug } : {}),
    },
  )
  return data.data
}

/**
 * `asSuperAdmin` false leaves out the name, GSTIN, PAN and status, which only a super
 * admin may change (the API refuses them otherwise). status_id is sent only when set.
 */
export async function updateBusiness(
  businessId: number,
  input: BusinessInput,
  options: { asSuperAdmin: boolean; statusId?: number },
) {
  const { business_name, gstin, pan_no, ...shared } = input
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.UPDATE,
    business_id: businessId,
    ...shared,
    ...(options.asSuperAdmin
      ? {
          business_name,
          gstin,
          pan_no,
          ...(options.statusId ? { status_id: options.statusId } : {}),
        }
      : {}),
  })
  return data
}

/** Super admin only: the business is marked Closed; nothing is deleted. */
export async function closeBusiness(businessId: number) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.DELETE,
    business_id: businessId,
  })
  return data
}
