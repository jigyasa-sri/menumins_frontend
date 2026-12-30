/** The chef hat on its own, for places too narrow for the wordmark. */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M7 14.5C4.5 14.5 3 12.8 3 10.7 3 8.5 4.8 7 7 7.2 7.8 5 9.7 3.8 12 3.8s4.2 1.2 5 3.4c2.2-.2 4 1.3 4 3.5 0 2.1-1.5 3.8-4 3.8V20H7z" />
      <path d="M7 17h10" />
    </svg>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <LogoMark />
      <span className="text-[28px] font-bold">MenuMins</span>
    </div>
  )
}
