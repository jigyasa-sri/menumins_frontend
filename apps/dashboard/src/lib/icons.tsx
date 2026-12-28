import {
  Building2,
  CreditCard,
  Database,
  Dot,
  Settings,
  ShieldCheck,
  Store,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react'

/**
 * modules.module_icon, sub_module.sub_module_icon and pages.page_icon hold lucide
 * component names. They are listed here rather than looked up on a namespace import,
 * which would pull all ~1500 icons into the bundle: add a line when a new icon shows
 * up in the database. Anything unknown falls back to a neutral dot.
 */
const navIcons: Record<string, LucideIcon> = {
  Building2,
  CreditCard,
  Database,
  Settings,
  ShieldCheck,
  Store,
  UserCog,
  Users,
}

export function NavIcon({
  name,
  className,
}: {
  name: string | null
  className?: string
}) {
  const Icon = (name ? navIcons[name] : undefined) ?? Dot
  return <Icon className={className} aria-hidden="true" />
}
