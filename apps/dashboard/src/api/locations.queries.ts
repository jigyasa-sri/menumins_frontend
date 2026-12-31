import { useQuery } from '@tanstack/react-query'
import { getCities, getStates } from '@/api/locations'

/** States and cities hardly ever change, so one fetch lasts the whole visit. */
const locationKeys = {
  states: ['locations', 'states'] as const,
  cities: (stateId: number | null) => ['locations', 'cities', stateId] as const,
}

export function useStates() {
  return useQuery({
    queryKey: locationKeys.states,
    queryFn: getStates,
    staleTime: Infinity,
  })
}

/** Cities of the state picked in a form; off until there is one. */
export function useCities(stateId: number | null) {
  return useQuery({
    queryKey: locationKeys.cities(stateId),
    queryFn: () => getCities(stateId as number),
    enabled: stateId !== null,
    staleTime: Infinity,
  })
}
