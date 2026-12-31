import { api, type ApiSuccessResponse } from '@/lib/api'

/** One route for both lookups, told apart by action_type. */
const LOCATIONS_URL = '/api/v1/common/locations'

export type State = {
  state_id: number
  state_name: string
  gst_state_code: string | null
}

export type City = {
  city_id: number
  city_name: string
  state_id: number
  pincode: string | null
}

/** Every active state, sorted by name. Any logged-in user may ask. */
export async function getStates() {
  const { data } = await api.post<ApiSuccessResponse<State[]>>(LOCATIONS_URL, {
    action_type: 1,
  })
  return data.data
}

/** Active cities of one state, sorted by name. Throws 404 for an unknown state. */
export async function getCities(stateId: number) {
  const { data } = await api.post<ApiSuccessResponse<City[]>>(LOCATIONS_URL, {
    action_type: 2,
    state_id: stateId,
  })
  return data.data
}
