import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '@/api/auth'
import { getApiErrorMessage } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import { Logo } from '@/components/Logo'
import { FeatureCarousel } from './FeatureCarousel'

const labelClass = 'text-[14px] font-semibold'

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const loadSession = useAuthStore((state) => state.loadSession)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSigningIn) return

    const form = new FormData(event.currentTarget)
    setError('')
    setIsSigningIn(true)
    try {
      await login({
        loginId: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
      })
      // Cookies are set; pull the user, their businesses and their page permissions
      // into the store before the first screen renders and asks what it may show.
      await loadSession()
      navigate('/', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not sign you in. Please try again.'))
    } finally {
      setIsSigningIn(false)
    }
  }

  // Side by side the page is exactly one viewport tall and never scrolls; each half
  // takes its own scrollbar instead, for windows shorter than the tightened layout.
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans leading-[normal] text-foreground lg:h-dvh lg:min-h-0 lg:flex-row lg:overflow-hidden">
      <main className="flex min-w-0 flex-col items-center justify-between gap-8 px-5 py-8 sm:px-8 sm:py-10 lg:h-full lg:flex-1 lg:gap-4 lg:overflow-y-auto lg:py-6 laptop-short:py-4">
        {/* Brand on small screens; on large ones an empty box that keeps the form centred. */}
        <div className="w-full max-w-[380px]">
          <Logo className="text-primary lg:hidden" />
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-[380px] flex-col gap-[18px] lg:gap-4 laptop-short:gap-3"
        >
          <div className="flex flex-col gap-2 laptop-short:gap-1">
            <h2 className="font-serif text-[34px] sm:text-[40px] laptop-short:text-[30px]">
              Welcome back!
            </h2>
            <p className="mb-2 text-[16px] text-[#5d4a3f] laptop-short:mb-0">
              Sign in to your MenuMins account.
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-[10px] border border-destructive/30 bg-destructive/10 px-4 py-3 text-[14px] text-destructive"
            >
              {error}
            </p>
          )}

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
              className="h-[50px] rounded-[10px] border border-input bg-card px-4 text-[16px] lg:text-[15px] laptop-short:h-11 placeholder:text-[#7d6c61]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <div className="flex h-[52px] items-center rounded-[10px] border border-input bg-card laptop-short:h-11">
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
            <label className="flex min-h-11 items-center gap-2 laptop-short:min-h-9">
              <input type="checkbox" name="remember" className="size-[18px] accent-coffee" />
              Remember me
            </label>
            <a
              href="#forgot"
              className="py-3 font-semibold text-primary hover:text-cocoa laptop-short:py-1.5"
            >
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            disabled={isSigningIn}
            className="h-[52px] rounded-[10px] bg-primary text-[16px] font-bold text-primary-foreground transition-colors hover:bg-cocoa disabled:cursor-not-allowed disabled:opacity-60 laptop-short:h-11"
          >
            {isSigningIn ? 'Signing in…' : 'Sign In →'}
          </button>

          <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
            <span className="h-px grow bg-border" />
            or
            <span className="h-px grow bg-border" />
          </div>

          <button
            type="button"
            className="h-[50px] rounded-[10px] border border-input bg-card text-[15px] font-semibold transition-colors hover:bg-muted laptop-short:h-11"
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
