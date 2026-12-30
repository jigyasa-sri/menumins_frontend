import { useEffect, useState, type TransitionEvent } from 'react'
import { Logo } from '@/components/Logo'
import { MenuPreview, PhonePreview, QrPreview, SheetSyncPreview } from './FeaturePreviews'

const SLIDE_DURATION_MS = 5000
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

const slides = [
  {
    title: 'Digital menu management',
    description:
      'Add dishes, change prices and mark items sold out. Your menu updates in one place.',
    Preview: MenuPreview,
  },
  {
    title: 'Menu sync with Google Sheets and Excel',
    description:
      'Keep your menu in a spreadsheet and sync it to MenuMins without typing it again.',
    Preview: SheetSyncPreview,
  },
  {
    title: 'QR code generation',
    description: 'Create a QR code for every table, then download and print it.',
    Preview: QrPreview,
  },
  {
    title: 'Customers scan and browse',
    description: 'Guests scan the QR code at their table and see your menu on their own phone.',
    Preview: PhonePreview,
  },
]

// The first slide is repeated at the end so the track can loop without rewinding.
const track = [...slides, slides[0]]

export function FeatureCarousel() {
  // Index into `track`; reaches slides.length while showing the repeated first slide.
  const [position, setPosition] = useState(0)
  const [animate, setAnimate] = useState(true)
  const [autoScroll, setAutoScroll] = useState(() => !window.matchMedia(REDUCED_MOTION_QUERY).matches)

  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY)
    const onChange = () => setAutoScroll(!query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  function goTo(index: number) {
    setAnimate(true)
    setPosition(index)
  }

  // Restarts on every move, so picking a slide gives it a full interval.
  useEffect(() => {
    if (!autoScroll) return
    const timer = setTimeout(
      () => goTo(position >= slides.length ? 1 : position + 1),
      SLIDE_DURATION_MS,
    )
    return () => clearTimeout(timer)
  }, [position, autoScroll])

  // Once the repeated slide is in view, jump back to the real first one unseen.
  function handleTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || position < slides.length) return
    setAnimate(false)
    setPosition(0)
  }

  const current = position % slides.length

  return (
    <section
      aria-label="MenuMins features"
      className="relative flex min-w-0 grow flex-col overflow-hidden bg-espresso lg:order-first lg:flex-[1.35_1_0%]"
    >
      {/* Café photo slot: add an `absolute inset-0 size-full object-cover` <img> inside this div. */}
      <div aria-hidden="true" className="absolute inset-0 bg-espresso-soft" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#1e1009]/62" />

      <div className="relative mx-auto flex w-full max-w-[600px] grow flex-col justify-between gap-6 px-5 py-10 text-[#fdf3e7] sm:px-8 lg:mx-0 lg:max-w-none lg:overflow-y-auto lg:px-10 laptop-short:gap-3 laptop-short:py-4 xl:px-14">
        <Logo className="text-[#f0d2b0] max-lg:hidden" />

        <h1 className="max-w-[560px] font-serif text-[30px] leading-[1.15] sm:text-[36px] laptop-short:text-[28px] xl:text-[40px]">
          Your restaurant. Your business. Simplified.
        </h1>

        <div aria-roledescription="carousel" className="flex flex-col gap-5 laptop-short:gap-3">
          <div className="overflow-hidden">
            <div
              onTransitionEnd={handleTransitionEnd}
              style={{ transform: `translateX(-${position * 100}%)` }}
              className={`flex ${animate ? 'transition-transform duration-600 ease-in-out motion-reduce:transition-none' : ''}`}
            >
              {track.map(({ title, description, Preview }, index) => (
                <div
                  key={index}
                  inert={index !== position}
                  className="flex w-full shrink-0 flex-col gap-5 laptop-short:gap-3"
                >
                  {/* Fixed height, so the heading below does not jump between slides. */}
                  <div className="flex min-h-[300px] items-center laptop-short:min-h-[244px]">
                    {/* zoom, not scale: the previews have fixed heights, and only zoom
                        gives back the space it shrinks them by. */}
                    <div className="w-full laptop-short:[zoom:0.82]">
                      <Preview />
                    </div>
                  </div>
                  <div className="flex min-h-[92px] flex-col gap-1.5 laptop-short:min-h-[76px]">
                    <h2 className="text-[20px] font-bold sm:text-[24px]">{title}</h2>
                    <p className="max-w-[480px] text-[15px] leading-normal text-sand sm:text-[16px]">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="-ml-2 flex items-center">
            {slides.map((slide, index) => (
              <button
                key={slide.title}
                type="button"
                aria-label={`Show feature ${index + 1}`}
                aria-current={index === current}
                onClick={() => goTo(index)}
                className="flex size-11 items-center justify-center laptop-short:size-9"
              >
                <span
                  className={`h-2 rounded-full transition-[width] ${index === current ? 'w-7 bg-apricot' : 'w-2 bg-taupe'}`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
