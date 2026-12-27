import { prefs, set, useUI, ui } from '../../store'
import { edges } from './actions'
const held = new Set<string>(),
  taps = new Set<string>()
let masks: number[] = [],
  last: number[] = [],
  touch = 0,
  touchTap = 0
export function touching(bits: number, activate = true) {
  if (activate) touchTap |= bits & ~touch
  else touchTap = 0
  touch = bits
  if (activate) ui({ device: 'touch' })
}
export const compactKey = (code: string) =>
  /^Numpad[1-5]$/.test(code) ? code.replace('Numpad', 'Digit') : ''
export const keyLabel = (code: string) =>
  compactKey(code)
    ? code.slice(-1) + ' / Num ' + code.slice(-1)
    : code
        .replace('Key', '')
        .replace('Digit', '')
        .replace('Space', 'Espacio')
        .replace('Enter', 'Intro')
const state = useUI.getState
function nav(i: number) {
  const nodes = Array.from(
    document.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
  ).filter((v) => v.offsetWidth > 0)
  const current = document.activeElement as HTMLButtonElement
  if (i === 4) {
    ;(nodes.includes(current) ? current : nodes[0])?.click()
    return
  }
  if (i === 7 || i === 10) {
    document.querySelector<HTMLButtonElement>('[data-back]')?.click()
    return
  }
  if (i > 3) return
  if (!nodes.includes(current)) {
    nodes[0]?.focus()
    return
  }
  const center = (n: HTMLElement) => {
    const b = n.getBoundingClientRect()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
  const [x, y] = center(current)
  const score = (n: HTMLElement) => {
    const [nx, ny] = center(n),
      dx = nx - x,
      dy = ny - y,
      dir = [-dx, dx, -dy, dy][i]
    return dir > 4 ? dir + Math.abs(i < 2 ? dy : dx) * 3 : Infinity
  }
  const next = [...nodes].sort((a, b) => score(a) - score(b))[0]
  if (next && isFinite(score(next))) next.focus()
  else
    nodes[
      (nodes.indexOf(current) + (i % 2 ? 1 : -1) + nodes.length) % nodes.length
    ]?.focus()
}
function capture(code: string | number) {
  const n = state().capture
  if (n < 0) return false
  if (code === 'Escape') {
    ui({ capture: -1 })
    return true
  }
  const p = prefs()
  function swap<T>(list: T[], v: T) {
    const a = list.slice(),
      i = a.indexOf(v)
    if (i >= 0) a[i] = a[n % 11]
    a[n % 11] = v
    return a
  }
  if (typeof code === 'number' && n < 11) set({ pad: swap(p.pad, code) })
  else if (typeof code === 'string' && n >= 11)
    set({
      keys: p.keys.map((a, i) =>
        i === Math.floor(n / 11) - 1 ? swap(a, code) : a,
      ),
    })
  else return true
  ui({ capture: -1 })
  return true
}
const playing = () => state().page === 'fight' && !state().paused
export function setup() {
  window.onkeydown = (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.code === 'Escape' && state().capture < 0 && playing()) {
      e.preventDefault()
      if (!e.repeat) ui({ paused: true })
      return
    }
    if (e.code !== 'Tab' || playing()) e.preventDefault()
    if (e.repeat || capture(e.code)) return
    ui({ device: 'keyboard' })
    if (playing()) {
      held.add(e.code)
      taps.add(e.code)
      if (prefs().keys.some((a) => a[10] === e.code)) ui({ paused: true })
    } else {
      const i = [
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Enter',
        '',
        '',
        'Escape',
      ].indexOf(
        (
          {
            KeyA: 'ArrowLeft',
            KeyD: 'ArrowRight',
            KeyW: 'ArrowUp',
            KeyS: 'ArrowDown',
            NumpadEnter: 'Enter',
          } as Record<string, string>
        )[e.code] ?? e.code,
      )
      if (i >= 0 || e.code === 'Space') nav(i >= 0 ? i : 4)
    }
  }
  window.onkeyup = (e) => held.delete(e.code)
  window.onblur = () => {
    held.clear()
    taps.clear()
    touchTap = touch = 0
    if (playing()) ui({ paused: true })
  }
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') ui({ device: 'touch' })
  })
  function poll() {
    const pads = navigator.getGamepads?.() ?? []
    const ids = Array.from(pads, (p) => p?.id || '')
    if (ids.join() !== state().pads.join()) ui({ pads: ids })
    const { pad, dead, sense } = prefs()
    masks = Array.from(pads, (p, i) => {
      if (!p) {
        last[i] = 0
        return 0
      }
      const raw = p.buttons.reduce(
        (m, b, j) => (b.pressed ? m | (1 << j) : m),
        0,
      )
      const press = edges(raw, last[i] || 0).pressed
      last[i] = raw
      if (press && capture(31 - Math.clz32(press)))
        return prefs().pad.reduce(
          (m, b, j) => (raw & (1 << b) ? m | (1 << j) : m),
          0,
        )
      const axes = [-p.axes[0], p.axes[0], -p.axes[1], p.axes[1]]
      const m = pad.reduce(
        (m, b, j) =>
          raw & (1 << b) || axes[j] > Math.min(0.95, dead / sense)
            ? m | (1 << j)
            : m,
        0,
      )
      const start = edges(m, masks[i] || 0).pressed
      if (start) {
        ui({ device: 'pad', pad: p.id })
        if (playing()) {
          if (start & 1024) ui({ paused: true })
        } else nav(31 - Math.clz32(start))
      }
      return m
    })
    requestAnimationFrame(poll)
  }
  poll()
}
export function inputs() {
  const p = prefs(),
    boards = p.keys.map((a) =>
      a.reduce((m, v, i) => {
        const alt = compactKey(v)
        const pressed =
          held.has(v) ||
          taps.has(v) ||
          (alt &&
            !p.keys.some((keys) => keys.includes(alt)) &&
            (held.has(alt) || taps.has(alt)))
        return pressed ? m | (1 << i) : m
      }, 0),
    )
  taps.clear()
  const mobile = touch | touchTap
  touchTap = 0
  const attached = masks
    .map((_, i) => i)
    .filter((i) => state().pads[i] && !p.assign.includes(i + 3))
  const auto = p.assign.map((a, i) => (a ? -1 : i)).filter((i) => i >= 0)
  const available = boards.filter((_, i) => !p.assign.includes(i + 1))
  const sources = [
    0,
    ...boards,
    ...Array.from({ length: 4 }, (_, i) => masks[i] || 0),
    mobile,
  ]
  return p.assign.map((v, i) => {
    if (v) return sources[v]
    const slot = auto.indexOf(i)
    const board =
      attached.length && p.rules.humans > attached.length
        ? slot - attached.length
        : slot
    return (
      (masks[attached[slot]] || 0) |
      (available[board] || 0) |
      (slot || p.assign.includes(7) ? 0 : mobile)
    )
  })
}
export function padName(b: number) {
  const id = state().pad
  return (
    (/Sony|DualSense|Wireless Controller/i.test(id)
      ? ['×', '○', '□', '△', 'L1', 'R1']
      : ['A', 'B', 'X', 'Y', 'LB', 'RB'])[b] ||
    (
      { 9: 'Start', 12: '↑', 13: '↓', 14: '←', 15: '→' } as Record<
        number,
        string
      >
    )[b] ||
    'B' + b
  )
}
