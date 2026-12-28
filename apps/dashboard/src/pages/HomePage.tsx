import { useAuthStore } from '@/store/auth.store'

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

export function HomePage() {
  const user = useAuthStore((state) => state.user)
  const firstName = user?.full_name.split(/\s+/)[0] ?? ''

  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-[34px] font-bold">
        {greeting()}, {firstName}!
      </h1>
      <p className="text-[16px] text-muted-foreground">
        Here's what's happening with your restaurant today.
      </p>
    </div>
  )
}
