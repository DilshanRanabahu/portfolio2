import { useEffect, useRef, useState } from 'react'

// Two solar sites and a wind site stream readings to a gateway. The gateway
// stores them in a time-series database and pushes them to a live dashboard
// over a WebSocket. An illustration with made-up values, not real grid data.

type Pt = [number, number]
type Edge = { from: Pt; c: Pt; to: Pt }

const quad = (e: Edge, p: number): Pt => {
  const q = 1 - p
  return [
    q * q * e.from[0] + 2 * q * p * e.c[0] + p * p * e.to[0],
    q * q * e.from[1] + 2 * q * p * e.c[1] + p * p * e.to[1],
  ]
}
const path = (e: Edge) => `M${e.from[0]} ${e.from[1]} Q${e.c[0]} ${e.c[1]} ${e.to[0]} ${e.to[1]}`

const sites = [
  { name: 'Solar A', kind: 'solar' as const, at: [60, 80] as Pt, kw: (t: number) => 420 + 18 * Math.sin(t / 1700) + 9 * Math.sin(t / 530 + 1) },
  { name: 'Solar B', kind: 'solar' as const, at: [60, 205] as Pt, kw: (t: number) => 310 + 14 * Math.sin(t / 2100 + 2) + 7 * Math.sin(t / 610) },
  { name: 'Wind C', kind: 'wind' as const, at: [60, 330] as Pt, kw: (t: number) => 180 + 38 * Math.sin(t / 900 + 0.5) + 18 * Math.sin(t / 370 + 2) },
]
const total = (t: number) => sites.reduce((s, x) => s + x.kw(t), 0)

const inbound: Edge[] = [
  { from: [100, 80], c: [150, 80], to: [175, 195] },
  { from: [100, 205], c: [138, 205], to: [175, 205] },
  { from: [100, 330], c: [150, 330], to: [175, 215] },
]
const toDb: Edge = { from: [225, 229], c: [225, 270], to: [225, 302] }
const toDash: Edge = { from: [275, 205], c: [308, 205], to: [340, 205] }

const PERIOD = 1600
const TRAVEL = 900
const STEP = 400 // chart sample spacing
const SAMPLES = 40
const fmt = new Intl.NumberFormat('en-US')

function useClock() {
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [t, setT] = useState(5000)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (still) return
    let raf = 0
    let last = performance.now()
    let time = 5000
    let visible = false
    let lastPaint = 0
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64)
      last = now
      if (visible) {
        time += dt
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

function Solar({ at: [x, y] }: { at: Pt }) {
  return (
    <g stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" fill="none" strokeLinejoin="round">
      <path d={`M${x - 26} ${y + 10} L${x - 16} ${y - 12} L${x + 26} ${y - 12} L${x + 16} ${y + 10} Z`} fill="var(--surface)" />
      <path d={`M${x - 21} ${y - 1} L${x + 21} ${y - 1} M${x - 7} ${y + 10} L${x + 3} ${y - 12} M${x + 6} ${y + 10} L${x + 15} ${y - 12} M${x - 19} ${y + 10} L${x - 9} ${y - 12}`} strokeOpacity="0.25" />
      <path d={`M${x} ${y + 10} L${x} ${y + 20} M${x - 8} ${y + 20} L${x + 8} ${y + 20}`} />
    </g>
  )
}

function Wind({ at: [x, y], t }: { at: Pt; t: number }) {
  const hub: Pt = [x, y - 8]
  return (
    <g stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" fill="none" strokeLinecap="round">
      <path d={`M${x} ${hub[1]} L${x} ${y + 20} M${x - 8} ${y + 20} L${x + 8} ${y + 20}`} />
      <g transform={`rotate(${(t * 0.14) % 360} ${hub[0]} ${hub[1]})`} strokeWidth="2">
        {[0, 120, 240].map((a) => (
          <line key={a} x1={hub[0]} y1={hub[1]} x2={hub[0]} y2={hub[1] - 20} transform={`rotate(${a} ${hub[0]} ${hub[1]})`} />
        ))}
      </g>
      <circle cx={hub[0]} cy={hub[1]} r="2.5" fill="var(--surface)" />
    </g>
  )
}

function Pulse({ e, t, offset, period = PERIOD, travel = TRAVEL }: { e: Edge; t: number; offset: number; period?: number; travel?: number }) {
  const p = (((t + offset) % period) + period) % period / travel
  if (p > 1) return null
  const [x, y] = quad(e, p)
  return <circle cx={x} cy={y} r="3" fill="var(--accent)" opacity={p < 0.1 ? p * 10 : p > 0.9 ? (1 - p) * 10 : 1} />
}

export function EnergyFlow() {
  const { t, ref } = useClock()
  const now = total(t)

  // the chart scrolls smoothly: sample on a fixed grid, shift by the remainder
  const base = Math.floor(t / STEP) * STEP
  const shift = (t - base) / STEP
  const CW = 260
  const CH = 56
  const lo = 820
  const hi = 1000
  const pts = Array.from({ length: SAMPLES + 1 }, (_, k) => {
    const v = k === 0 ? now : total(base - (k - 1) * STEP)
    const x = k === 0 ? CW : CW - ((k - 1 + shift) / SAMPLES) * CW
    const y = CH - ((v - lo) / (hi - lo)) * CH
    return [Math.max(0, x), y] as Pt
  })
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const readings = 1284000 + Math.floor(t / 100) * 3
  const hubLit = inbound.some((_, i) => {
    const since = (((t + i * 530) % PERIOD) + PERIOD) % PERIOD - TRAVEL
    return since >= 0 && since < 180
  })

  return (
    <div ref={ref} className="absolute inset-0 flex items-center justify-center gap-10 px-6 sm:gap-16">
      <svg viewBox="0 0 450 410" className="h-[88%] w-auto text-fg" role="img" aria-label="Animation: two solar sites and a wind site stream readings to a gateway, which stores them and pushes them to a live dashboard">
        {/* wires */}
        <g stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" fill="none">
          {inbound.map((e, i) => <path key={i} d={path(e)} />)}
          <path d={path(toDb)} />
          <path d={path(toDash)} />
        </g>

        {/* sites */}
        {sites.map((s) => (
          <g key={s.name}>
            {s.kind === 'solar' ? <Solar at={s.at} /> : <Wind at={s.at} t={t} />}
            <text x={s.at[0]} y={s.at[1] + 40} textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity="0.7" fontFamily="var(--font-sans)">{s.name}</text>
            <text x={s.at[0]} y={s.at[1] + 55} textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity="0.45" fontFamily="var(--font-sans)" className="tabular-nums">{s.kw(t).toFixed(0)} kW</text>
          </g>
        ))}

        {/* pulses */}
        {inbound.map((e, i) => <Pulse key={i} e={e} t={t} offset={i * 530} />)}
        <Pulse e={toDb} t={t} offset={0} period={PERIOD / 3} travel={420} />
        <Pulse e={toDash} t={t} offset={200} period={PERIOD / 3} travel={360} />

        {/* gateway */}
        <rect x="175" y="181" width="100" height="48" rx="10" fill="var(--surface)" stroke={hubLit ? 'var(--accent)' : 'currentColor'} strokeOpacity={hubLit ? 0.9 : 0.35} strokeWidth="1.5" />
        <text x="225" y="209" textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity="0.8" fontFamily="var(--font-sans)">API gateway</text>

        {/* time-series store */}
        <g stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" fill="var(--surface)">
          <path d="M199 310 L199 342 A26 7 0 0 0 251 342 L251 310" />
          <ellipse cx="225" cy="310" rx="26" ry="7" />
          <path d="M199 326 A26 7 0 0 0 251 326" fill="none" strokeOpacity="0.2" />
        </g>
        <text x="225" y="370" textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity="0.7" fontFamily="var(--font-sans)">InfluxDB</text>

        {/* dashboard */}
        <text x="307" y="195" textAnchor="middle" fontSize="11" fill="currentColor" fillOpacity="0.45" fontFamily="var(--font-sans)">WebSocket</text>
        <rect x="340" y="172" width="92" height="64" rx="6" fill="var(--surface)" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
        <path d="M386 236 L386 248 M374 248 L398 248" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
        {sites.map((s, i) => {
          const h = (s.kw(t) / 480) * 40
          return <rect key={s.name} x={356 + i * 22} y={226 - h} width="14" height={h} rx="2" fill={i === 0 ? 'var(--accent)' : 'currentColor'} fillOpacity={i === 0 ? 0.9 : 0.25} />
        })}
        <text x="386" y="270" textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity="0.7" fontFamily="var(--font-sans)">Dashboard</text>
      </svg>

      <div className="hidden w-[300px] rounded-2xl border border-line bg-surface p-5 shadow-soft md:block">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium">Live output</p>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <span className="size-1.5 rounded-full bg-[#16a34a] dark:bg-[#4cc38a]" />
            3 sites online
          </p>
        </div>
        <p className="mt-2 font-serif text-[32px] leading-tight tabular-nums">
          {now.toFixed(0)}
          <span className="ml-1 font-sans text-sm text-muted">kW</span>
        </p>
        <svg viewBox={`0 0 ${CW} ${CH}`} className="mt-2 h-[56px] w-full overflow-visible" aria-hidden="true">
          {[0, CH / 2, CH].map((y) => (
            <line key={y} x1="0" x2={CW} y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
          ))}
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={pts[0][0]} cy={pts[0][1]} r="3" fill="var(--accent)" />
        </svg>
        <p className="mt-1 flex justify-between text-xs text-faint">
          <span>16 s ago</span>
          <span>now</span>
        </p>
        <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
          {sites.map((s) => (
            <li key={s.name} className="flex items-center justify-between py-2">
              <span>{s.name}</span>
              <span className="tabular-nums">{s.kw(t).toFixed(0)} kW</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between text-xs text-muted">
          <span>Readings stored</span>
          <span className="tabular-nums">{fmt.format(readings)}</span>
        </p>
        <p className="mt-1 text-xs text-faint">Illustration, not real grid data</p>
      </div>
    </div>
  )
}
