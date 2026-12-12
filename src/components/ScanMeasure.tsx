import { Check, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

// A T-shirt on the desk under a top-down camera: a scan passes over it, key
// points appear, then each measurement is drawn, counted and checked against
// its tolerance. An illustration with made-up values, not production data.

const CYCLE = 7200
const SCAN = [200, 1400] as const // scan line sweeps top to bottom
const POINTS_AT = 1450
const FADE_OUT = 6600

type Dim = {
  name: string
  value: number
  target: string
  ok: boolean
  at: number
  line: string // the dimension line with end ticks, in SVG path syntax
  label: { x: number; y: number; anchor?: 'start' | 'middle' | 'end' }
  ext?: string // dashed extension lines
}

const dims: Dim[] = [
  {
    name: 'Shoulder', value: 448.0, target: '446 ± 4', ok: true, at: 1900,
    line: 'M60 40 L340 40 M60 34 L60 46 M340 34 L340 46', label: { x: 200, y: 32 },
    ext: 'M60 46 L60 96 M340 46 L340 96',
  },
  {
    name: 'Chest', value: 524.0, target: '520 ± 6', ok: true, at: 2450,
    line: 'M90 200 L310 200 M90 194 L90 206 M310 194 L310 206', label: { x: 200, y: 192 },
  },
  {
    name: 'Body length', value: 712.0, target: '710 ± 6', ok: true, at: 3000,
    line: 'M140 60 L140 360 M134 60 L146 60 M134 360 L146 360', label: { x: 148, y: 284, anchor: 'start' },
  },
  {
    name: 'Sleeve', value: 201.5, target: '195 ± 4', ok: false, at: 3550,
    line: 'M347 92 L391 170 M342 95 L352 89 M386 173 L396 167', label: { x: 398, y: 128, anchor: 'start' },
  },
  {
    name: 'Hem', value: 518.5, target: '520 ± 6', ok: true, at: 4100,
    line: 'M90 382 L310 382 M90 376 L90 388 M310 376 L310 388', label: { x: 200, y: 398 },
    ext: 'M90 364 L90 376 M310 364 L310 376',
  },
]
const DRAW_MS = 450
const DONE_AT = dims[dims.length - 1].at + DRAW_MS + 200

const keypoints: [number, number][] = [
  [140, 60], [260, 60], [60, 100], [340, 100], [16, 178], [384, 178],
  [90, 170], [310, 170], [90, 360], [310, 360],
]

const SHIRT = 'M140 60 Q200 94 260 60 L340 100 L384 178 L332 200 L310 170 L310 360 L90 360 L90 170 L68 200 L16 178 L60 100 Z'

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
const ease = (v: number) => 1 - Math.pow(1 - clamp01(v), 3)

function useLoopTime() {
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [t, setT] = useState(still ? DONE_AT + 500 : 0)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (still) return
    let raf = 0
    let last = performance.now()
    let time = 0
    let visible = false
    let lastPaint = 0
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64)
      last = now
      if (visible) {
        time = (time + dt) % CYCLE
        if (now - lastPaint > 30) {
          lastPaint = now
          setT(time)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !document.hidden
    })
    if (ref.current) io.observe(ref.current)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [still])

  return { t, ref }
}

export function ScanMeasure() {
  const { t, ref } = useLoopTime()
  const scanP = clamp01((t - SCAN[0]) / (SCAN[1] - SCAN[0]))
  const scanY = -10 + 420 * scanP
  const scanning = t >= SCAN[0] && t < SCAN[1]
  const overlay = t > FADE_OUT ? 1 - clamp01((t - FADE_OUT) / 600) : 1
  const status = t < SCAN[1] ? 'Scanning' : t < DONE_AT ? 'Measuring' : 'Done'
  const passed = dims.filter((d) => d.ok).length

  return (
    <div ref={ref} className="absolute inset-0 flex items-center justify-center gap-10 px-6 sm:gap-16">
      <svg viewBox="0 0 450 410" className="h-[88%] w-auto text-fg" role="img" aria-label="Animation: a T-shirt is scanned, then shoulder, chest, body length, sleeve and hem are measured">
        <defs>
          <clipPath id="scanned">
            <rect x="0" y="0" width="450" height={Math.max(0, scanY)} />
          </clipPath>
          <linearGradient id="scanBand" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* camera frame corners */}
        <g stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" fill="none">
          <path d="M2 22 L2 2 L22 2 M428 2 L448 2 L448 22 M448 388 L448 408 L428 408 M22 408 L2 408 L2 388" />
        </g>

        {/* the garment */}
        <path d={SHIRT} fill="var(--surface)" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M168 66 Q200 84 232 66" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" />

        {/* outline detected where the scan has passed */}
        <g clipPath="url(#scanned)" opacity={overlay}>
          <path d={SHIRT} fill="none" stroke="var(--accent)" strokeOpacity="0.45" strokeWidth="1.75" strokeLinejoin="round" />
        </g>

        {/* scan line with a soft trailing band */}
        {scanning && (
          <g>
            <rect x="0" y={scanY - 60} width="450" height="60" fill="url(#scanBand)" />
            <line x1="0" x2="450" y1={scanY} y2={scanY} stroke="var(--accent)" strokeWidth="1.5" />
          </g>
        )}

        {/* key points */}
        <g opacity={overlay}>
          {keypoints.map(([x, y], i) => {
            const a = ease((t - POINTS_AT - i * 35) / 200)
            return a > 0 ? (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={3.5 * a} fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
            ) : null
          })}
        </g>

        {/* measurements */}
        <g opacity={overlay} stroke="var(--accent)" strokeWidth="1.5" fill="none" strokeLinecap="round">
          {dims.map((d) => {
            const a = clamp01((t - d.at) / DRAW_MS)
            if (a <= 0) return null
            return (
              <g key={d.name}>
                {d.ext && <path d={d.ext} strokeDasharray="3 3" strokeOpacity={0.6 * a} />}
                <path d={d.line} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ease(a)} />
              </g>
            )
          })}
        </g>
        <g opacity={overlay} fill="var(--accent)" fontSize="13" fontFamily="var(--font-sans)" className="tabular-nums">
          {dims.map((d) => {
            const a = clamp01((t - d.at - 150) / DRAW_MS)
            if (a <= 0) return null
            return (
              <text key={d.name} x={d.label.x} y={d.label.y} textAnchor={d.label.anchor ?? 'middle'} opacity={Math.min(1, a * 3)}>
                {(d.value * ease(a)).toFixed(1)}
              </text>
            )
          })}
        </g>
      </svg>

      <div className="hidden w-[300px] rounded-2xl border border-line bg-surface p-5 shadow-soft md:block">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium">T-shirt · size M</p>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <span className={`size-1.5 rounded-full ${status === 'Done' ? 'bg-[#16a34a] dark:bg-[#4cc38a]' : 'bg-accent'}`} />
            {status === 'Done' ? `Done, ${passed} of ${dims.length} pass` : status}
          </p>
        </div>
        <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
          {dims.map((d) => {
            const a = clamp01((t - d.at - 150) / DRAW_MS)
            const done = t >= d.at + DRAW_MS + 150 && t < FADE_OUT + 600
            const shown = a > 0 && t < FADE_OUT + 600
            return (
              <li key={d.name} className="grid grid-cols-[1fr_auto_16px] items-center gap-3 py-2.5">
                <span>
                  {d.name}
                  <span className="block text-xs text-faint tabular-nums">{d.target}</span>
                </span>
                <span className={`tabular-nums ${shown ? '' : 'text-faint'}`}>{shown ? (d.value * ease(a)).toFixed(1) : '—'}</span>
                {done ? (
                  d.ok ? (
                    <Check className="size-4 text-[#16a34a] dark:text-[#4cc38a]" strokeWidth={1.75} aria-label="Within tolerance" />
                  ) : (
                    <X className="size-4 text-[#dc2626] dark:text-[#e5484d]" strokeWidth={1.75} aria-label="Out of tolerance" />
                  )
                ) : (
                  <span />
                )}
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-xs text-faint">
          Illustration, not production data
        </p>
      </div>
    </div>
  )
}
