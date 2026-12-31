import { BUSINESS_STATUS, type BusinessRecord } from '@/api/businesses.types'
import type { BusinessFormValues } from '@/pages/business/profile/BusinessForm'

/** Form values from a stored business, for the edit screen. */
export function valuesFromBusiness(business: BusinessRecord): BusinessFormValues {
  return {
    business_name: business.business_name,
    business_alias: business.business_alias ?? '',
    slug: business.slug,
    address: business.address ?? '',
    state_id: String(business.state_id),
    city_id: String(business.city_id),
    pincode: business.pincode ?? '',
    contact_person: business.contact_person ?? '',
    contact_mobile: business.contact_mobile ?? '',
    email: business.email ?? '',
    website: business.website ?? '',
    gstin: business.gstin ?? '',
    pan_no: business.pan_no ?? '',
    status_id: String(business.status_id),
    owner_name: '',
    owner_email: '',
    owner_mobile: '',
  }
}

export const EMPTY_BUSINESS_VALUES: BusinessFormValues = {
  business_name: '',
  business_alias: '',
  slug: '',
  address: '',
  state_id: '',
  city_id: '',
  pincode: '',
  contact_person: '',
  contact_mobile: '',
  email: '',
  website: '',
  gstin: '',
  pan_no: '',
  status_id: String(BUSINESS_STATUS.ACTIVE),
  owner_name: '',
  owner_email: '',
  owner_mobile: '',
}

/** The shared part of what register and update send. */
export function inputFromValues(values: BusinessFormValues) {
  return {
    business_name: values.business_name,
    business_alias: values.business_alias,
    address: values.address,
    state_id: Number(values.state_id),
    city_id: Number(values.city_id),
    pincode: values.pincode,
    contact_person: values.contact_person,
    contact_mobile: values.contact_mobile,
    email: values.email,
    website: values.website,
    gstin: values.gstin,
    pan_no: values.pan_no,
  }
}
