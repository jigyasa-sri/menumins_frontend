import { useState } from 'react'
import { ImageOff, UtensilsCrossed } from 'lucide-react'
import { cn } from 'cn'
import type { FoodType } from '@/api/menuItems.types'
import { FOOD_TYPE_LABEL } from '@/pages/menu/items/itemFormat'

/** The marks Indian menus use: a dot in a square, green / red / amber. */
const FOOD_TYPE_CLASS: Record<FoodType, string> = {
  VEG: 'border-[#2f7d32] text-[#2f7d32]',
  NON_VEG: 'border-[#b3261e] text-[#b3261e]',
  EGG: 'border-[#c98a04] text-[#c98a04]',
}

export function FoodTypeMark({
  type,
  withLabel = false,
}: {
  type: FoodType
  withLabel?: boolean
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        role="img"
        aria-label={FOOD_TYPE_LABEL[type]}
        title={FOOD_TYPE_LABEL[type]}
        className={cn(
          'inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] border-[1.5px]',
          FOOD_TYPE_CLASS[type],
        )}
      >
        <span className="size-2 rounded-full bg-current" />
      </span>
      {withLabel && <span>{FOOD_TYPE_LABEL[type]}</span>}
    </span>
  )
}

/**
 * The item's picture from its https link, or a placeholder when it has none or the
 * link does not load (a broken link must not leave a broken-image icon on the list).
 */
export function ItemImage({
  url,
  name,
  className,
}: {
  url: string | null | undefined
  name: string
  className?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const failed = Boolean(url) && failedUrl === url

  if (!url || failed) {
    const Icon = failed ? ImageOff : UtensilsCrossed
    return (
      <span
        aria-hidden="true"
        className={cn(
          'flex shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground',
          className,
        )}
      >
        <Icon className="size-1/2 max-h-5 max-w-5" />
      </span>
    )
  }

  return (
    <img
      src={url}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(url)}
      className={cn('shrink-0 rounded-lg bg-muted object-cover', className)}
    />
  )
}
