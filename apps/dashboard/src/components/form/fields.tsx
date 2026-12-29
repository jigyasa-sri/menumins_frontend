import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from 'cn'

const inputClass =
  'h-11 w-full rounded-[10px] border border-input bg-card px-3.5 text-[15px] placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground'

const errorClass = 'border-destructive focus:border-destructive'

type FieldShellProps = {
  id: string
  label: string
  /** Validation message; replaces the hint while it is set. */
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
}

/** Label, control and message, so every field reads the same. */
function FieldShell({ id, label, error, hint, required, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[14px] font-semibold">
        {label}
        {required && (
          <span className="text-destructive" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-[13px] text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

/** Props every field adds on top of its native element's. */
type FieldProps = {
  label: string
  error?: string
  hint?: string
}

export type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> &
  FieldProps & { id?: string }

/**
 * Single-line input. The rest of the props go straight to the element, so
 * react-hook-form's register() spreads onto it:
 *
 *   <TextField label="Role name" required {...register('role_name')}
 *              error={errors.role_name?.message} />
 */
export function TextField({ label, error, hint, className, id, ...props }: TextFieldProps) {
  const autoId = useId()
  const fieldId = id ?? autoId

  return (
    <FieldShell
      id={fieldId}
      label={label}
      error={error}
      hint={hint}
      required={props.required}
    >
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(inputClass, error && errorClass, className)}
        {...props}
      />
    </FieldShell>
  )
}

export type TextareaFieldProps = Omit<ComponentProps<'textarea'>, 'id'> &
  FieldProps & { id?: string }

export function TextareaField({
  label,
  error,
  hint,
  className,
  id,
  rows = 4,
  ...props
}: TextareaFieldProps) {
  const autoId = useId()
  const fieldId = id ?? autoId

  return (
    <FieldShell
      id={fieldId}
      label={label}
      error={error}
      hint={hint}
      required={props.required}
    >
      <textarea
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(
          inputClass,
          'h-auto py-2.5 leading-relaxed',
          error && errorClass,
          className,
        )}
        {...props}
      />
    </FieldShell>
  )
}

export type SelectOption = {
  value: string | number
  label: string
  disabled?: boolean
}

export type SelectFieldProps = Omit<ComponentProps<'select'>, 'id' | 'children'> &
  FieldProps & {
    id?: string
    options: SelectOption[]
    /** Disabled first option, shown while nothing is picked. */
    placeholder?: string
  }

export function SelectField({
  label,
  error,
  hint,
  className,
  id,
  options,
  placeholder,
  ...props
}: SelectFieldProps) {
  const autoId = useId()
  const fieldId = id ?? autoId

  return (
    <FieldShell
      id={fieldId}
      label={label}
      error={error}
      hint={hint}
      required={props.required}
    >
      <select
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(inputClass, 'pr-2', error && errorClass, className)}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}

export type SwitchFieldProps = Omit<ComponentProps<'input'>, 'id' | 'type'> &
  FieldProps & { id?: string }

/**
 * On / off field. It is a real checkbox behind a switch, so register() works on it
 * the same as on any other field.
 */
export function SwitchField({
  label,
  error,
  hint,
  className,
  id,
  ...props
}: SwitchFieldProps) {
  const autoId = useId()
  const fieldId = id ?? autoId

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={fieldId}
        className="flex w-fit cursor-pointer items-center gap-3 text-[14px] font-semibold"
      >
        <span className="relative inline-flex">
          <input
            id={fieldId}
            type="checkbox"
            className={cn('peer size-0 opacity-0', className)}
            aria-describedby={error ? `${fieldId}-error` : undefined}
            {...props}
          />
          <span
            aria-hidden="true"
            className="block h-6 w-11 rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:opacity-50"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-card shadow-sm transition-transform peer-checked:translate-x-5"
          />
        </span>
        {label}
      </label>
      {error ? (
        <p id={`${fieldId}-error`} role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-[13px] text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

/** A value the user cannot change, shown in the same rhythm as the editable fields. */
export function ReadOnlyField({
  label,
  value,
  hint,
  error,
}: {
  label: string
  value: ReactNode
  hint?: string
  /** For a value the form still validates, e.g. a business it could not work out. */
  error?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[14px] font-semibold">{label}</span>
      <div
        className={cn(
          'flex h-11 items-center rounded-[10px] border border-border bg-muted px-3.5 text-[15px] text-muted-foreground',
          error && errorClass,
        )}
      >
        {value}
      </div>
      {error ? (
        <p role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-[13px] text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}
