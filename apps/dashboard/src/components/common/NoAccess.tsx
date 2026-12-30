import { ShieldAlert } from 'lucide-react'

/**
 * Shown instead of a screen the user has no permission for. The API would refuse
 * the calls anyway; this keeps the refusal from looking like a broken page.
 */
export function NoAccess({
  what = 'this page',
}: {
  /** Named in the sentence, e.g. "the roles page". */
  what?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <ShieldAlert className="size-10 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-[22px] font-bold">No access</h1>
      <p className="max-w-[420px] text-[15px] text-muted-foreground">
        Your role does not give you access to {what}. Ask an administrator if you
        need it.
      </p>
    </div>
  )
}
