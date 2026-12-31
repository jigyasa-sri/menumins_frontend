import type { BusinessStatusCode } from '@/api/businesses.types'
import { Badge, type BadgeVariant } from '@/components/common/Badge'

const STATUS_VARIANT: Record<BusinessStatusCode, BadgeVariant> = {
  ACTIVE: 'success',
  PENDING: 'warning',
  SUSPENDED: 'destructive',
  CLOSED: 'neutral',
}

/** The business's status as a coloured pill, the same on every screen. */
export function BusinessStatusBadge({
  code,
  name,
}: {
  code: BusinessStatusCode
  name: string
}) {
  return <Badge variant={STATUS_VARIANT[code] ?? 'neutral'}>{name}</Badge>
}
