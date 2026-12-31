import { useMemo, useState } from 'react'
import { Ban, Eye, Pencil, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useBusinesses, useCloseBusiness } from '@/api/businesses.queries'
import type { BusinessRecord, BusinessStatusCode } from '@/api/businesses.types'
import { ButtonLink } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Select, type SelectItem } from '@/components/common/Select'
import { ListLayout, type ListColumn } from '@/components/list/ListLayout'
import { RowActions } from '@/components/list/RowActions'
import { getApiErrorMessage } from '@/lib/api'
import { EMPTY_VALUE } from '@/lib/format'
import {
  BUSINESS_CREATE_PATH,
  businessEditPath,
  businessPath,
} from '@/pages/business/profile/business.routes'
import { BusinessStatusBadge } from '@/pages/business/profile/businessStatus'

type StatusFilter = 'all' | BusinessStatusCode

const STATUS_OPTIONS: SelectItem<StatusFilter>[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'CLOSED', label: 'Closed' },
]

/** Super admin: every business on MenuMins, with register and close. */
export function BusinessListPage() {
  const { data, isPending, isFetching, error, refetch } = useBusinesses()
  const closeBusiness = useCloseBusiness()

  const [status, setStatus] = useState<StatusFilter>('all')
  // The row being confirmed, so the dialog can name it even as the list refetches
  const [businessToClose, setBusinessToClose] = useState<BusinessRecord | null>(null)

  const businesses = useMemo(() => {
    const all = data ?? []
    return status === 'all' ? all : all.filter((row) => row.status_code === status)
  }, [data, status])

  const columns = useMemo<ListColumn<BusinessRecord>[]>(
    () => [
      {
        key: 'business_name',
        header: 'Business',
        sortValue: (row) => row.business_name,
        searchValue: (row) =>
          `${row.business_name} ${row.business_alias ?? ''} ${row.slug} ${row.gstin ?? ''}`,
        cell: (row) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{row.business_name}</span>
            <span className="text-[12px] text-muted-foreground">{row.slug}</span>
          </div>
        ),
      },
      {
        key: 'city_name',
        header: 'Location',
        sortValue: (row) => row.city_name,
        searchValue: (row) => `${row.city_name} ${row.state_name}`,
        cell: (row) => (
          <div className="flex flex-col gap-0.5">
            <span>{row.city_name}</span>
            <span className="text-[12px] text-muted-foreground">{row.state_name}</span>
          </div>
        ),
      },
      {
        key: 'owner_name',
        header: 'Owner',
        hideOnMobile: true,
        sortValue: (row) => row.owner_name,
        searchValue: (row) => `${row.owner_name ?? ''} ${row.owner_email ?? ''}`,
        cell: (row) =>
          row.owner_name ? (
            <div className="flex flex-col gap-0.5">
              <span>{row.owner_name}</span>
              <span className="text-[12px] text-muted-foreground">
                {row.owner_email ?? EMPTY_VALUE}
              </span>
            </div>
          ) : (
            EMPTY_VALUE
          ),
      },
      {
        key: 'branch_count',
        header: 'Branches',
        align: 'right',
        width: 'w-[100px]',
        hideOnMobile: true,
        sortValue: (row) => row.branch_count,
        cell: (row) => row.branch_count,
      },
      {
        key: 'user_count',
        header: 'Users',
        align: 'right',
        width: 'w-[90px]',
        hideOnMobile: true,
        sortValue: (row) => row.user_count,
        cell: (row) => row.user_count,
      },
      {
        key: 'status',
        header: 'Status',
        width: 'w-[120px]',
        sortValue: (row) => row.status_name,
        cell: (row) => (
          <BusinessStatusBadge code={row.status_code} name={row.status_name} />
        ),
      },
    ],
    [],
  )

  async function handleClose() {
    if (!businessToClose) return
    try {
      await closeBusiness.mutateAsync(businessToClose.business_id)
      toast.success(`${businessToClose.business_name} closed`)
      setBusinessToClose(null)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not close this business.'))
    }
  }

  const addButton = (
    <ButtonLink to={BUSINESS_CREATE_PATH}>
      <Plus className="size-4" aria-hidden="true" />
      Register business
    </ButtonLink>
  )

  return (
    <>
      <ListLayout
        title="Businesses"
        description="Every business on MenuMins."
        actions={addButton}
        emptyAction={addButton}
        emptyTitle="No businesses yet"
        emptyDescription="Register a business to give its owner a dashboard and a menu."
        searchPlaceholder="Search businesses..."
        columns={columns}
        rows={businesses}
        rowKey={(row) => row.business_id}
        isLoading={isPending}
        isRefreshing={isFetching}
        error={error ? getApiErrorMessage(error, 'Could not load businesses.') : undefined}
        onRetry={() => void refetch()}
        filters={
          <Select
            label="Filter by status"
            value={status}
            options={STATUS_OPTIONS}
            onChange={setStatus}
            className="w-[150px]"
          />
        }
        rowActions={(row) => (
          <RowActions
            actions={[
              { label: 'View business', icon: Eye, to: businessPath(row.business_id) },
              {
                label: 'Edit business',
                icon: Pencil,
                to: businessEditPath(row.business_id),
              },
              {
                label: 'Close business',
                icon: Ban,
                variant: 'destructive',
                hidden: row.status_code === 'CLOSED',
                onClick: () => setBusinessToClose(row),
              },
            ]}
          />
        )}
      />

      <ConfirmDialog
        open={businessToClose !== null}
        title="Close this business?"
        description={
          businessToClose && (
            <>
              <strong>{businessToClose.business_name}</strong> will be marked Closed.
              Nothing is deleted, and you can set it back to Active from its edit
              screen.
            </>
          )
        }
        confirmLabel="Close business"
        isWorking={closeBusiness.isPending}
        onConfirm={() => void handleClose()}
        onCancel={() => setBusinessToClose(null)}
      />
    </>
  )
}
