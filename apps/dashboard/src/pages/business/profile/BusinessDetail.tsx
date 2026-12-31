import { Pencil } from 'lucide-react'
import { useBusiness } from '@/api/businesses.queries'
import { ButtonLink } from '@/components/common/Button'
import type { BackLink } from '@/components/common/PageHeader'
import { DetailLayout, type DetailItem } from '@/components/detail/DetailLayout'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE, formatDateTime } from '@/lib/format'
import { businessEditPath } from '@/pages/business/profile/business.routes'
import { BusinessStatusBadge } from '@/pages/business/profile/businessStatus'

/**
 * One business, read-only. The owner's profile screen and the super admin's detail
 * screen are the same view; only the way back differs.
 */
export function BusinessDetail({
  businessId,
  backTo,
  canEdit,
}: {
  businessId: number | null
  backTo?: BackLink
  canEdit: boolean
}) {
  const { data: business, isPending, error, refetch } = useBusiness(businessId)

  const items: DetailItem[] = business
    ? [
        { label: 'Business name', value: business.business_name },
        { label: 'Short name', value: business.business_alias ?? EMPTY_VALUE },
        {
          label: 'Menu link',
          value: <code className="text-[14px]">{business.slug}</code>,
        },
        {
          label: 'Status',
          value: (
            <BusinessStatusBadge
              code={business.status_code}
              name={business.status_name}
            />
          ),
        },
        { label: 'GSTIN', value: business.gstin ?? EMPTY_VALUE },
        { label: 'PAN', value: business.pan_no ?? EMPTY_VALUE },
        { label: 'Address', value: business.address ?? EMPTY_VALUE, wide: true },
        { label: 'City', value: business.city_name },
        { label: 'State', value: business.state_name },
        { label: 'Pincode', value: business.pincode ?? EMPTY_VALUE },
        { label: 'Contact person', value: business.contact_person ?? EMPTY_VALUE },
        { label: 'Contact mobile', value: business.contact_mobile ?? EMPTY_VALUE },
        { label: 'Email', value: business.email ?? EMPTY_VALUE },
        {
          label: 'Website',
          value: business.website ? (
            <a
              href={business.website}
              target="_blank"
              rel="noreferrer noopener"
              className="text-primary underline-offset-2 hover:underline"
            >
              {business.website}
            </a>
          ) : (
            EMPTY_VALUE
          ),
        },
        {
          label: 'Owner',
          value: business.owner_name ? (
            <div className="flex flex-col gap-0.5">
              <span>{business.owner_name}</span>
              <span className="text-[13px] text-muted-foreground">
                {business.owner_email ?? EMPTY_VALUE}
              </span>
            </div>
          ) : (
            EMPTY_VALUE
          ),
        },
        { label: 'Time zone', value: business.timezone ?? EMPTY_VALUE },
        { label: 'Branches', value: business.branch_count },
        { label: 'Users', value: business.user_count },
        { label: 'Created', value: formatDateTime(business.created_on) },
        {
          label: 'Last modified',
          value: business.modify_on ? formatDateTime(business.modify_on) : EMPTY_VALUE,
        },
      ]
    : []

  return (
    <DetailLayout
      title={business?.business_name ?? 'Business profile'}
      description={business ? `${business.city_name}, ${business.state_name}` : undefined}
      backTo={backTo}
      actions={
        business &&
        canEdit && (
          <ButtonLink to={businessEditPath(business.business_id)} variant="secondary">
            <Pencil className="size-4" aria-hidden="true" />
            Edit profile
          </ButtonLink>
        )
      }
      items={items}
      isLoading={businessId !== null && isPending}
      error={
        businessId === null
          ? 'Select a business in the header to see its profile.'
          : error
            ? getApiErrorMessage(error, 'Could not load this business.')
            : undefined
      }
      onRetry={businessId === null ? undefined : () => void refetch()}
    />
  )
}
