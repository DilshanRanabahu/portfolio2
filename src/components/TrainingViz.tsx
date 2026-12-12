import { useEffect, useRef } from 'react'

// Hero background: a small neural network learning live, drawn across the
// whole hero with no frame. On wide screens it fills the right side next to
// the text; on narrow screens it sits under the text.
// Garment images feed in, signals travel through the layers, predictions
// come out, An illustration in code.

const LAYERS = [4, 6, 6, 3]
const CLASSES = ['Shirt', 'Trouser', 'Jacket']
const EPOCHS = 40
const TRAIN_MS = 22000
const HOLD_MS = 6000
const CYCLE_MS = TRAIN_MS + HOLD_MS
const SEG_MS = 800
const FEED_MS = 2000 // how long an image takes to reach the input layer
const FADE_MS = 500
const CONTENT_W = 1152 // max-w-6xl

type Pulse = { path: number[]; seg: number; t: number; back: boolean }
type Chip = { cls: number; node: number; jitter: number; t: number }
type Colors = { fg: string; muted: string; faint: string; line: string; surface: string; accent: string; font: string }
type Region = { x: number; y: number; w: number; h: number }

const loss = (p: number) => 0.09 + 1.05 * Math.exp(-4.2 * p) + 0.035 * Math.sin(p * 80) * Math.exp(-2.5 * p)
const accuracy = (p: number) => 0.97 - 0.62 * Math.exp(-4.6 * p)

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function readColors(): Colors {
  const cs = getComputedStyle(document.documentElement)
  const v = (n: string) => cs.getPropertyValue(n).trim()
  return {
    fg: v('--fg'),
    muted: v('--muted'),
    faint: v('--faint'),
    line: v('--line-strong'),
    surface: v('--surface'),
    accent: v('--accent'),
    font: getComputedStyle(document.body).fontFamily,
  }
}

// Tiny garment glyphs in a 16×16 box.
function garment(ctx: CanvasRenderingContext2D, cls: number) {
  ctx.beginPath()
  if (cls === 1) {
    ctx.moveTo(4, 2); ctx.lineTo(12, 2); ctx.lineTo(13.5, 15); ctx.lineTo(9.5, 15)
    ctx.lineTo(8, 7); ctx.lineTo(6.5, 15); ctx.lineTo(2.5, 15); ctx.closePath()
  } else {
    ctx.moveTo(5.5, 2); ctx.quadraticCurveTo(8, 3.5, 10.5, 2); ctx.lineTo(14, 4)
    ctx.lineTo(15.5, 7.5); ctx.lineTo(13, 8.5); ctx.lineTo(12.5, 7.5); ctx.lineTo(12.5, 15)
    ctx.lineTo(3.5, 15); ctx.lineTo(3.5, 7.5); ctx.lineTo(3, 8.5); ctx.lineTo(0.5, 7.5)
    ctx.lineTo(2, 4); ctx.closePath()
    if (cls === 2) { ctx.moveTo(8, 3.5); ctx.lineTo(8, 15) }
  }
  ctx.stroke()
}

export function TrainingViz() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = canvas.current!
    const box = cv.parentElement!
    const ctx = cv.getContext('2d')!
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let colors = readColors()
    let W = 0
    let H = 0
    let R: Region = { x: 0, y: 0, w: 0, h: 0 }

    const rand = rng(7)
    const weights = LAYERS.slice(0, -1).map((n, l) =>
      Array.from({ length: n }, () => Array.from({ length: LAYERS[l + 1] }, () => rand() * 2 - 1)),
    )
    const act = LAYERS.map((n) => new Array(n).fill(0))
    const bars = [1 / 3, 1 / 3, 1 / 3]
    let target = [1 / 3, 1 / 3, 1 / 3]
    let truth = 0
    let pulses: Pulse[] = []
    let chips: Chip[] = []
    let clock = still ? TRAIN_MS : 0
    let nextChip = 0
    let nextPulse = 0
    let nextBack = 0

    // ---- layout ----
    const wide = () => W >= 1024
    const layout = () => {
      if (wide()) {
        const left = Math.max(0, (W - CONTENT_W) / 2) + 32
        const right = W - left
        const x = left + (right - left) * 0.54
        // readouts, labels and six rows of nodes, kept together and
        // centred in the hero like the text beside them
        const top = 96
        const avail = Math.min(H, 960) - 32 - top
        const ideal = 64 + 6.5 * 64 + 16
        const h = Math.min(avail, ideal)
        R = { x, y: top + (avail - h) / 2, w: right - x, h }
      } else {
        const pad = W >= 640 ? 32 : 24
        R = { x: pad, y: H - 316, w: W - pad * 2, h: 304 }
      }
    }
    const netTop = () => R.y + 80
    const netH = () => R.h - 80 - 8
    const layerX = (l: number) => R.x + [0.1, 0.32, 0.54, 0.7][l] * R.w
    const gapFor = (l: number) => {
      const base = Math.min(wide() ? 64 : 46, netH() / (wide() ? 6.5 : 5))
      return l === 3 ? base * 1.5 : base
    }
    const nodeY = (l: number, i: number) => netTop() + netH() / 2 - ((LAYERS[l] - 1) * gapFor(l)) / 2 + i * gapFor(l)
    const nodeR = () => (wide() ? 8 : 7)

    const resize = () => {
      const r = box.getBoundingClientRect()
      W = r.width
      H = r.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      cv.style.width = `${W}px`
      cv.style.height = `${H}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      layout()
    }
    resize()

    // ---- simulation ----
    const randomPath = (from = Math.floor(rand() * LAYERS[0])) => [from, ...LAYERS.slice(1).map((n) => Math.floor(rand() * n))]

    const predict = (p: number) => {
      const a = (accuracy(p) - 0.35) / 0.62
      const right = rand() > (1 - a) * 0.55
      const top = 0.38 + 0.58 * a * (0.85 + rand() * 0.15)
      const winner = right ? truth : (truth + 1 + Math.floor(rand() * 2)) % 3
      const others = [0, 1, 2].filter((c) => c !== winner)
      const split = 0.55 + rand() * 0.3
      target = [0, 0, 0]
      target[winner] = top
      target[others[0]] = (1 - top) * split
      target[others[1]] = (1 - top) * (1 - split)
    }

    const step = (dt: number) => {
      clock += dt
      if (clock >= CYCLE_MS) {
        clock = 0
        nextChip = nextPulse = nextBack = 0
        chips = []
        pulses = []
      }
      const p = Math.min(clock / TRAIN_MS, 1)
      const training = clock < TRAIN_MS

      if (clock >= nextChip) {
        chips.push({ cls: Math.floor(rand() * 3), node: Math.floor(rand() * LAYERS[0]), jitter: rand() * 24 - 12, t: 0 })
        nextChip = clock + (training ? 1500 : 2200)
      }
      for (const c of chips) {
        c.t += dt
        if (c.t >= FEED_MS && c.t - dt < FEED_MS) {
          truth = c.cls
          act[0][c.node] = 1
          for (let k = 0; k < 3; k++) pulses.push({ path: randomPath(c.node), seg: 0, t: -k * 220, back: false })
        }
      }
      chips = chips.filter((c) => c.t < FEED_MS + FADE_MS)

      if (clock >= nextPulse) {
        pulses.push({ path: randomPath(), seg: 0, t: 0, back: false })
        nextPulse = clock + (training ? 420 : 650)
      }
      if (training && clock >= nextBack) {
        pulses.push({ path: randomPath(), seg: LAYERS.length - 2, t: 0, back: true })
        nextBack = clock + 1100
      }

      for (const pu of pulses) {
        pu.t += dt
        if (pu.t >= SEG_MS) {
          pu.t -= SEG_MS
          if (pu.back) {
            act[pu.seg][pu.path[pu.seg]] = Math.max(act[pu.seg][pu.path[pu.seg]], 0.35)
            pu.seg -= 1
          } else {
            const l = pu.seg + 1
            act[l][pu.path[l]] = 1
            if (l === LAYERS.length - 1) predict(p)
            pu.seg += 1
          }
        }
      }
      pulses = pulses.filter((pu) => (pu.back ? pu.seg >= 0 : pu.seg < LAYERS.length - 1))

      const decay = Math.exp(-dt / 700)
      for (const layer of act) for (let i = 0; i < layer.length; i++) layer[i] *= decay
      const k = 1 - Math.exp(-dt / 400)
      for (let i = 0; i < 3; i++) bars[i] += (target[i] - bars[i]) * k
    }

    // ---- drawing ----
    const draw = () => {
      const c = colors
      const p = Math.min(clock / TRAIN_MS, 1)
      const training = clock < TRAIN_MS
      ctx.clearRect(0, 0, W, H)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      // readouts above the network
      ctx.globalAlpha = 1
      ctx.font = `500 14px ${c.font}`
      ctx.textAlign = 'left'
      ctx.fillStyle = c.accent
      ctx.beginPath()
      ctx.arc(R.x + 4, R.y + 16, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = c.fg
      ctx.fillText(training ? 'Training' : 'Model ready', R.x + 16, R.y + 21)
      const stats: [string, string, string][] = [
        ['Epoch', `${Math.max(1, Math.ceil(p * EPOCHS))}/${EPOCHS}`, '40/40'],
        ['Loss', loss(p).toFixed(3), '0.000'],
        ['Accuracy', `${Math.round(accuracy(p) * 100)}%`, '100%'],
      ]
      ctx.font = `400 14px ${c.font}`
      ctx.textAlign = 'right'
      let sx = R.x + R.w
      for (let i = stats.length - 1; i >= 0; i--) {
        if (W < 420 && i === 2) continue
        const [label, value, widest] = stats[i]
        ctx.fillStyle = c.fg
        ctx.fillText(value, sx, R.y + 21)
        sx -= ctx.measureText(widest).width + 6
        ctx.fillStyle = c.faint
        ctx.fillText(label, sx, R.y + 21)
        sx -= ctx.measureText(label).width + 20
      }
      ctx.strokeStyle = c.line
      ctx.lineWidth = 1
      ctx.globalAlpha = 0.6
      ctx.beginPath()
      ctx.moveTo(R.x, R.y + 40)
      ctx.lineTo(R.x + R.w, R.y + 40)
      ctx.stroke()

      // edges
      ctx.strokeStyle = c.fg
      for (let l = 0; l < LAYERS.length - 1; l++) {
        for (let i = 0; i < LAYERS[l]; i++) {
          for (let j = 0; j < LAYERS[l + 1]; j++) {
            const w = Math.abs(weights[l][i][j])
            ctx.globalAlpha = 0.05 + 0.24 * w * w * (0.15 + 0.85 * p)
            ctx.lineWidth = 0.6 + 1.2 * w * p
            ctx.beginPath()
            ctx.moveTo(layerX(l), nodeY(l, i))
            ctx.lineTo(layerX(l + 1), nodeY(l + 1, j))
            ctx.stroke()
          }
        }
      }

      // signals
      for (const pu of pulses) {
        if (pu.t < 0) continue
        const s = Math.min(pu.t / SEG_MS, 1)
        const from = pu.back ? pu.seg + 1 : pu.seg
        const to = pu.back ? pu.seg : pu.seg + 1
        const x = layerX(from) + (layerX(to) - layerX(from)) * s
        const y = nodeY(from, pu.path[from]) + (nodeY(to, pu.path[to]) - nodeY(from, pu.path[from])) * s
        ctx.globalAlpha = pu.back ? 0.35 : 1
        ctx.fillStyle = pu.back ? c.muted : c.accent
        ctx.beginPath()
        ctx.arc(x, y, pu.back ? 2.25 : 3, 0, Math.PI * 2)
        ctx.fill()
      }

      // nodes
      const nr = nodeR()
      for (let l = 0; l < LAYERS.length; l++) {
        for (let i = 0; i < LAYERS[l]; i++) {
          const x = layerX(l)
          const y = nodeY(l, i)
          ctx.globalAlpha = 1
          ctx.fillStyle = c.surface
          ctx.strokeStyle = c.line
          ctx.lineWidth = 1.25
          ctx.beginPath()
          ctx.arc(x, y, nr, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          const a = act[l][i]
          if (a > 0.02) {
            ctx.globalAlpha = a
            ctx.fillStyle = c.accent
            ctx.beginPath()
            ctx.arc(x, y, nr - 2.5, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }

      // layer names
      ctx.globalAlpha = 1
      ctx.font = `400 13px ${c.font}`
      ctx.fillStyle = c.faint
      ctx.textAlign = 'center'
      const ly = Math.max(nodeY(1, 0) - 28, R.y + 64)
      ctx.fillText('Input', layerX(0), ly)
      ctx.fillText('Hidden layers', (layerX(1) + layerX(2)) / 2, ly)
      ctx.textAlign = 'left'
      ctx.fillText('Output', layerX(3) + 20, ly)

      // images feeding in
      const startX = wide() ? R.x - 90 : R.x - 10
      for (const ch of chips) {
        const s = Math.min(ch.t / FEED_MS, 1)
        const e = 1 - Math.pow(1 - s, 3)
        const tx = layerX(0) - 26
        const ty = nodeY(0, ch.node) + ch.jitter * (1 - e)
        const x = startX + (tx - startX) * e
        const fade = ch.t > FEED_MS ? 1 - (ch.t - FEED_MS) / FADE_MS : Math.min(ch.t / 500, 1)
        const size = 30 - 12 * Math.min(1, Math.max(0, (ch.t - FEED_MS * 0.8) / (FEED_MS * 0.2 + FADE_MS)))
        ctx.globalAlpha = Math.max(0, fade)
        ctx.fillStyle = c.surface
        ctx.strokeStyle = c.line
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.roundRect(x - size / 2, ty - size / 2, size, size, 7)
        ctx.fill()
        ctx.stroke()
        ctx.strokeStyle = c.muted
        ctx.lineWidth = 1.1
        ctx.save()
        const sc = (size / 30) * 1.15
        ctx.translate(x - 8 * sc, ty - 8 * sc)
        ctx.scale(sc, sc)
        garment(ctx, ch.cls)
        ctx.restore()
      }

      // predictions
      const ox = layerX(3) + 20
      const bw = R.x + R.w - ox
      const best = Math.max(...bars)
      for (let i = 0; i < 3; i++) {
        const y = nodeY(3, i)
        const top = bars[i] === best
        ctx.globalAlpha = 1
        ctx.font = `${top ? 500 : 400} 13px ${c.font}`
        ctx.textAlign = 'left'
        ctx.fillStyle = top ? c.fg : c.muted
        ctx.fillText(CLASSES[i], ox, y - 7)
        ctx.textAlign = 'right'
        ctx.fillStyle = c.faint
        ctx.fillText(`${Math.round(bars[i] * 100)}%`, ox + bw, y - 7)
        ctx.globalAlpha = 0.5
        ctx.fillStyle = c.line
        ctx.beginPath()
        ctx.roundRect(ox, y + 1, bw, 4, 2)
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.fillStyle = top ? c.accent : c.faint
        ctx.beginPath()
        ctx.roundRect(ox, y + 1, Math.max(4, bw * bars[i]), 4, 2)
        ctx.fill()
      }
    }

    // ---- loop ----
    let raf = 0
    let last = performance.now()
    let running = true
    const frame = (now: number) => {
      const dt = Math.min(now - last, 64)
      last = now
      if (running) {
        step(dt)
        draw()
      }
      raf = requestAnimationFrame(frame)
    }

    if (still) {
      truth = 1
      target = [0.04, 0.94, 0.02]
      bars.splice(0, 3, ...target)
      draw()
    } else {
      raf = requestAnimationFrame(frame)
    }

    const ro = new ResizeObserver(() => {
      resize()
      draw()
    })
    ro.observe(box)
    const io = new IntersectionObserver(([e]) => {
      running = e.isIntersecting && !document.hidden
      last = performance.now()
    })
    io.observe(box)
    const onVis = () => {
      running = !document.hidden
      last = performance.now()
    }
    document.addEventListener('visibilitychange', onVis)
    const mo = new MutationObserver(() => {
      colors = readColors()
      draw()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      mo.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <canvas ref={canvas} className="absolute inset-0" />
    </div>
  )
}
