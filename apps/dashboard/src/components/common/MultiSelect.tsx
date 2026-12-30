import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from 'cn'
import type { SelectItem, SelectSize, SelectValue } from '@/components/common/Select'

const sizeClass: Record<SelectSize, string> = {
  sm: 'min-h-10 text-[14px]',
  md: 'min-h-11 text-[15px]',
}

export type MultiSelectProps<T extends SelectValue> = {
  values: T[]
  options: SelectItem<T>[]
  onChange: (values: T[]) => void
  /** Names the control for screen readers. */
  label: string
  /** Shown while nothing is picked, e.g. "Select roles". */
  placeholder?: string
  size?: SelectSize
  disabled?: boolean
  /** Extra classes for the trigger, e.g. a width. */
  className?: string
  id?: string
}

/**
 * Dropdown that picks any number of values, drawn in the same box as Select. The
 * list stays open while ticking options off, since picking several is the point:
 *
 *   <MultiSelect label="Roles" values={roleIds} options={roleOptions}
 *                onChange={setRoleIds} placeholder="Select roles" />
 */
export function MultiSelect<T extends SelectValue>({
  values,
  options,
  onChange,
  label,
  placeholder = 'Select...',
  size = 'md',
  disabled = false,
  className,
  id,
}: MultiSelectProps<T>) {
  const autoId = useId()
  const triggerId = id ?? autoId
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const chosen = options.filter((option) => values.includes(option.value))

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex])

  /** Toggling keeps the order the options are listed in, not the order of clicks. */
  function toggle(index: number) {
    const option = options[index]
    if (!option || option.disabled) return
    const next = values.includes(option.value)
      ? values.filter((value) => value !== option.value)
      : options
          .filter(
            (item) => item.value === option.value || values.includes(item.value),
          )
          .map((item) => item.value)
    onChange(next)
  }

  function move(step: 1 | -1) {
    setActiveIndex((current) => {
      for (let hop = 1; hop <= options.length; hop += 1) {
        const index =
          (current + step * hop + options.length * hop) % options.length
        if (!options[index]?.disabled) return index
      }
      return current
    })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault()
        if (!open) setOpen(true)
        else move(event.key === 'ArrowDown' ? 1 : -1)
        return
      }
      case 'Enter':
      case ' ': {
        event.preventDefault()
        if (open) toggle(activeIndex)
        else setOpen(true)
        return
      }
      case 'Escape': {
        if (!open) return
        event.preventDefault()
        setOpen(false)
        return
      }
      case 'Tab': {
        setOpen(false)
      }
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={triggerId}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        aria-activedescendant={open ? `${triggerId}-option-${activeIndex}` : undefined}
        onClick={() => setOpen((isOpen) => !isOpen)}
        onKeyDown={handleKeyDown}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-xl border border-input bg-card px-3 py-1.5 text-left font-medium transition-colors',
          'hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          'disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground',
          sizeClass[size],
          className,
        )}
      >
        {chosen.length === 0 ? (
          <span className="truncate text-muted-foreground">{placeholder}</span>
        ) : (
          // Chips rather than a count, so a glance says which ones are on
          <span className="flex min-w-0 flex-wrap items-center gap-1">
            {chosen.map((option) => (
              <span
                key={option.value}
                className="max-w-full truncate rounded-md bg-muted px-2 py-0.5 text-[13px] font-semibold"
              >
                {option.label}
              </span>
            ))}
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-4 shrink-0 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div
          ref={listRef}
          role="listbox"
          aria-multiselectable="true"
          aria-label={label}
          className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-[280px] min-w-[200px] overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg"
        >
          {options.length === 0 && (
            <p className="px-2.5 py-2 text-[14px] text-muted-foreground">
              Nothing to pick from
            </p>
          )}
          {options.map((option, index) => {
            const isSelected = values.includes(option.value)
            return (
              <div
                key={option.value}
                id={`${triggerId}-option-${index}`}
                data-index={index}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                onPointerEnter={() => !option.disabled && setActiveIndex(index)}
                onClick={() => toggle(index)}
                className={cn(
                  'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px] transition-colors',
                  index === activeIndex && !option.disabled && 'bg-muted',
                  option.disabled && 'cursor-not-allowed text-muted-foreground opacity-60',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-4 shrink-0 items-center justify-center rounded border transition-colors',
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input bg-card',
                  )}
                >
                  {isSelected && <Check className="size-3" strokeWidth={3} />}
                </span>
                <span className={cn('truncate', isSelected && 'font-semibold')}>
                  {option.label}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
