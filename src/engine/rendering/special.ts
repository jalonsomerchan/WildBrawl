import { activeReach } from '../combat'
import type { Graphics } from 'pixi.js'
import type { Player } from '../simulation'
// Pixi joins an arc to the current path unless its start is explicit.
export function arc(
  g: Graphics,
  x: number,
  y: number,
  r: number,
  start: number,
  end: number,
) {
  return g
    .moveTo(x + r * Math.cos(start), y + r * Math.sin(start))
    .arc(x, y, r, start, end)
}
export function specialEffect(g: Graphics, p: Player) {
  const a = p.attack!
  const u = (a.tick - a.wind) / a.active
  const color = p.c.color
  const r = activeReach(a)
  const x = p.x,
    y = p.y - 39,
    d = p.face
  const style = { width: 6, color, alpha: 0.82 }
  switch (p.c.special.effect) {
    case 'surf': {
      const along = (v: number) => x + (a.vertical ? 0 : d * v)
      const high = (v: number) => y + a.vertical * v
      const end = along(r),
        crest = high(r)
      if (!a.vertical) {
        g.moveTo(x, y + 35)
          .quadraticCurveTo(end, y + 25, end, crest - 8)
          .bezierCurveTo(
            end,
            crest - 57,
            end - 58 * d,
            crest - 64,
            end - 69 * d,
            crest - 14,
          )
          .quadraticCurveTo(end - 35 * d, crest - 42, end - 41 * d, crest - 5)
          .quadraticCurveTo(end - 60 * d, crest + 22, x, y + 35)
          .fill({ color: 0x00abd9, alpha: 0.86 })
          .stroke({ width: 4, color: 0xbcffff })
      }
      for (let j = 0; j < 7; j++) {
        const v = r * (1 - j * 0.079),
          offset = Math.sin(j * 4 + u * 7) * 28
        g.circle(
          along(v) + (a.vertical ? offset : 0),
          high(v) + (a.vertical ? 0 : offset),
          3 + (j % 3),
        ).fill({ color: 0xddffff, alpha: 0.86 })
      }
      break
    }
    case 'moon': {
      const t = u * Math.PI * 1.35
      for (const sign of [-1, 1]) {
        const theta = t + (sign < 0 ? Math.PI : 0)
        arc(g, x, y, r - 12, theta, theta + 1.93).stroke({
          color: 0xfff0cc,
          width: 8,
        })
        for (let j = 0; j < 4; j++) {
          const h = theta + 0.48 * j
          g.star(
            x + Math.cos(h) * r,
            y + Math.sin(h) * r,
            4,
            10 - j,
            3,
            h,
          ).fill(j % 2 ? 0xffffff : 0xffb9ff)
        }
      }
      break
    }
    case 'ram': {
      for (let i = 0; i < 3; i++) {
        const start = x + d * (r - 32 - i * 29)
        g.moveTo(start, y - 35)
          .lineTo(start + 27 * d, y)
          .lineTo(start, y + 35)
          .stroke({ color: i === 0 ? 0xffffa1 : 0xff8828, width: 10 - i * 2 })
        g.moveTo(x - 100 * d, y + 24 * (i - 1))
          .lineTo(x, y + 24 * (i - 1))
          .stroke({ color: 0xffda74, width: 5 })
      }
      break
    }
    case 'gust':
      for (let i = 0; i < 3; i++) {
        const h = y + (i - 1) * 25,
          w = (r - 18) * ((u + i * 0.24) % 1)
        g.moveTo(x, h + 12)
          .quadraticCurveTo(x + d * w, h - 24, x + d * (w + 12), h)
          .quadraticCurveTo(x + d * (w + 15), h + 17, x + d * (w - 8), h + 12)
          .stroke({ ...style, color: 0xffffff })
      }
      break
    case 'bolt':
      for (const sign of [-1, 1]) {
        const h = y + sign * 20
        g.moveTo(x - d * 118, h)
          .lineTo(x - d * 48, h + sign * 16)
          .lineTo(x - d * 58, h - sign * 9)
          .lineTo(x + d * r, h + sign * 4)
          .stroke({ ...style, width: 12 })
          .stroke({ width: 3, color: 0xffffff })
      }
      break
    case 'quake':
      for (const sign of [-1, 1]) {
        const cx = x + sign * r * (0.4 + 0.55 * u)
        g.moveTo(cx - 40, p.y)
          .lineTo(cx - 23, p.y - 40)
          .lineTo(cx - 13, p.y - 16)
          .lineTo(cx, p.y - 90)
          .lineTo(cx + 19, p.y - 13)
          .lineTo(cx + 35, p.y - 44)
          .lineTo(cx + 43, p.y)
          .fill({ color, alpha: 0.78 })
          .stroke({ width: 3, color: 0xffffff })
      }
      break
    case 'spikes':
      for (let i = 0; i < 12; i++) {
        const t = (i * Math.PI) / 6 + u * 4
        const point = (angle: number, radius: number) => [
          x + Math.cos(angle) * radius,
          y + Math.sin(angle) * radius,
        ]
        g.poly([
          ...point(t - 0.24, r * 0.54),
          ...point(t, r),
          ...point(t + 0.24, r * 0.54),
        ])
          .fill(color)
          .stroke({ color: 0xffffff, width: 2 })
      }
      break
    case 'roll':
      for (let i = 0; i < 3; i++) {
        const t = i * 2.094 + u * 9
        arc(g, x, y, r - 12, t, t + 1.57).stroke({ color: 0xffe946, width: 9 })
        g.moveTo(x - d * 100, y + i * 19 - 20)
          .lineTo(x, y + i * 19 - 20)
          .stroke({ ...style, width: 4 })
      }
  }
}
