import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from 'cn'

/** Option values are the id or code a record is known by. */
export type SelectValue = string | number

export type SelectItem<T extends SelectValue> = {
  value: T
  label: string
  disabled?: boolean
}

export type SelectSize = 'sm' | 'md'

/** sm matches the toolbar controls, md the form fields. */
const sizeClass: Record<SelectSize, string> = {
  sm: 'h-10 text-[14px]',
  md: 'h-11 text-[15px]',
}

export type SelectProps<T extends SelectValue> = {
  value: T
  options: SelectItem<T>[]
  onChange: (value: T) => void
  /** Names the control for screen readers; there is no <label> on a filter. */
  label: string
  /** Shown when the value matches no option. */
  placeholder?: string
  size?: SelectSize
  disabled?: boolean
  /** Extra classes for the trigger, e.g. a width. */
  className?: string
  id?: string
}

/** The next option that can be picked, skipping disabled ones; wraps around. */
function nextEnabled<T extends SelectValue>(
  options: SelectItem<T>[],
  from: number,
  step: 1 | -1,
) {
  for (let hop = 1; hop <= options.length; hop += 1) {
    const index = (from + step * hop + options.length * hop) % options.length
    if (!options[index]?.disabled) return index
  }
  return from
}

function firstEnabled<T extends SelectValue>(options: SelectItem<T>[], step: 1 | -1) {
  return nextEnabled(options, step === 1 ? -1 : 0, step)
}

/**
 * Dropdown that picks one value, drawn in the app's own colours — the native
 * <select> hands its option list to the OS, which ignores the theme entirely.
 *
 *   <Select
 *     label="Filter by status"
 *     value={status}
 *     options={[{ value: 'all', label: 'All statuses' }]}
 *     onChange={setStatus}
 *   />
 */
export function Select<T extends SelectValue>({
  value,
  options,
  onChange,
  label,
  placeholder = 'Select...',
  size = 'sm',
  disabled = false,
  className,
  id,
}: SelectProps<T>) {
  const autoId = useId()
  const triggerId = id ?? autoId
  const [open, setOpen] = useState(false)
  // Which option the keyboard is on; separate from the chosen one until Enter
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  // Keep the keyboard's option in view when the list is taller than its box
  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex])

  function openAt(index: number) {
    setActiveIndex(index)
    setOpen(true)
  }

  function pick(index: number) {
    const option = options[index]
    if (!option || option.disabled) return
    onChange(option.value)
    setOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault()
        const step = event.key === 'ArrowDown' ? 1 : -1
        if (!open) {
          openAt(selectedIndex >= 0 ? selectedIndex : firstEnabled(options, step))
          return
        }
        setActiveIndex((current) => nextEnabled(options, current, step))
        return
      }
      case 'Home':
      case 'End': {
        if (!open) return
        event.preventDefault()
        setActiveIndex(firstEnabled(options, event.key === 'Home' ? 1 : -1))
        return
      }
      case 'Enter':
      case ' ': {
        event.preventDefault()
        if (open) pick(activeIndex)
        else openAt(selectedIndex >= 0 ? selectedIndex : firstEnabled(options, 1))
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
        onClick={() =>
          open
            ? setOpen(false)
            : openAt(selectedIndex >= 0 ? selectedIndex : firstEnabled(options, 1))
        }
        onKeyDown={handleKeyDown}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-xl border border-input bg-card px-3 font-medium whitespace-nowrap transition-colors',
          'hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          'disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground',
          sizeClass[size],
          className,
        )}
      >
        <span className={cn('truncate', !selected && 'text-muted-foreground')}>
          {selected?.label ?? placeholder}
        </span>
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
          aria-label={label}
          className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-[280px] min-w-[180px] overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg"
        >
          {options.map((option, index) => {
            const isSelected = option.value === value
            return (
              <div
                key={option.value}
                id={`${triggerId}-option-${index}`}
                data-index={index}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                onPointerEnter={() => !option.disabled && setActiveIndex(index)}
                onClick={() => pick(index)}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[14px] transition-colors',
                  index === activeIndex && !option.disabled && 'bg-muted',
                  isSelected && 'font-semibold text-foreground',
                  option.disabled && 'cursor-not-allowed text-muted-foreground opacity-60',
                )}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && (
                  <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
