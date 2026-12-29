import { QueryClient } from '@tanstack/react-query'

/**
 * Shared cache for every screen. A 401 is already handled by the axios interceptor
 * (refresh once, then end the session), so retrying here would only repeat a request
 * that is going to fail the same way.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})
