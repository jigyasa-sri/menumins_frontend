import { useState, type FormEvent } from 'react'
import { FeatureCarousel } from './FeatureCarousel'
import { Logo } from './Logo'

const labelClass = 'text-[14px] font-semibold'

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // TODO: call the sign-in API once it is available.
  }

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans leading-[normal] text-foreground lg:flex-row">
      <main className="flex min-w-0 flex-col items-center justify-between gap-8 px-5 py-8 sm:px-8 sm:py-10 lg:flex-1">
        {/* Brand on small screens; on large ones an empty box that keeps the form centred. */}
        <div className="w-full max-w-[380px]">
          <Logo className="text-primary lg:hidden" />
        </div>

        <form onSubmit={handleSubmit} className="flex w-full max-w-[380px] flex-col gap-[18px]">
          <div className="flex flex-col gap-2">
            <h2 className="font-serif text-[34px] sm:text-[40px]">Welcome back!</h2>
            <p className="mb-2 text-[16px] text-[#5d4a3f]">Sign in to your MenuMins account.</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="Enter your email"
              className="h-[50px] rounded-[10px] border border-input bg-card px-4 text-[16px] lg:text-[15px] placeholder:text-[#7d6c61]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <div className="flex h-[52px] items-center rounded-[10px] border border-input bg-card">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                className="h-full min-w-0 grow rounded-[10px] bg-transparent px-4 text-[16px] lg:text-[15px] placeholder:text-[#7d6c61]"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((shown) => !shown)}
                className="h-11 px-3.5 text-[13px] font-semibold text-primary"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" name="remember" className="size-[18px] accent-coffee" />
              Remember me
            </label>
            <a href="#forgot" className="py-3 font-semibold text-primary hover:text-cocoa">
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            className="h-[52px] rounded-[10px] bg-primary text-[16px] font-bold text-primary-foreground transition-colors hover:bg-cocoa"
          >
            Sign In →
          </button>

          <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
            <span className="h-px grow bg-border" />
            or
            <span className="h-px grow bg-border" />
          </div>

          <button
            type="button"
            className="h-[50px] rounded-[10px] border border-input bg-card text-[15px] font-semibold transition-colors hover:bg-muted"
          >
            Continue with Google
          </button>
        </form>

        <p className="text-[12px] text-muted-foreground">© 2026 MenuMins. All rights reserved.</p>
      </main>

      <FeatureCarousel />
    </div>
  )
}
