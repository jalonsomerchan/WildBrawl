import { useEffect, useRef } from 'react'
import { ArrowBigUp, Feather, Flame, Shield, Zap, Sword } from 'lucide-react'
import { touching } from '../engine/input'
import { usePrefs } from '../store'
export function Touch() {
  const { size, height, inset, opacity, order } = usePrefs()
  const active = useRef(new Map<number, number>())
  useEffect(() => () => touching(0, false), [])
  function handle(e: React.PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget,
      bit = Number(el.dataset.bit)
    if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId)
    const end = e.type === 'pointerup' || e.type === 'pointercancel'
    if (e.type === 'pointermove' && !el.hasPointerCapture(e.pointerId)) return
    let m = bit
    if (!bit) {
      const r = el.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5
      m =
        (x < -0.13 ? 1 : x > 0.13 ? 2 : 0) | (y < -0.18 ? 4 : y > 0.18 ? 8 : 0)
      el.style.setProperty(
        '--pos',
        end
          ? 'none'
          : 'translate(' +
              Math.max(-55, Math.min(55, x * 150)) +
              '%,' +
              Math.max(-55, Math.min(55, y * 150)) +
              '%)',
      )
    }
    if (end) active.current.delete(e.pointerId)
    else active.current.set(e.pointerId, m)
    el.classList.toggle('pressed', !end)
    touching([...active.current.values()].reduce((a, b) => a | b, 0))
  }
  const handlers = {
    onPointerDown: handle,
    onPointerMove: handle,
    onPointerUp: handle,
    onPointerCancel: handle,
  }
  return (
    <div
      className="touch"
      style={{
        fontSize: size * 0.108 + 'vh',
        opacity: opacity / 100,
        bottom: height + '%',
        left: inset + '%',
        right: inset + '%',
      }}
    >
      <div className="stick" data-bit={0} {...handlers}>
        <span />
      </div>
      <aside>
        {[Feather, Shield, Flame, Sword, Zap, ArrowBigUp].map((Icon, i) => (
          <div
            key={i}
            style={{ order: order[i] }}
            data-bit={[512, 256, 128, 64, 32, 16][i]}
            {...handlers}
          >
            <Icon />
          </div>
        ))}
      </aside>
    </div>
  )
}
