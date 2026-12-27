import type { Player } from '../simulation'
export type Box = { x: number; y: number; w: number; h: number }
export function hurt(p: Player): Box {
  const s = p.c.size
  return { x: p.x - 25 * s, y: p.y - 74 * s, w: 50 * s, h: 74 * s }
}
export function activeReach(a: NonNullable<Player['attack']>) {
  const progress = Math.min(
    1,
    Math.max(0, (a.tick - a.wind) / Math.max(1, a.active - 1)),
  )
  return a.reach * (a.startingReach + (1 - a.startingReach) * progress)
}
export function hit(p: Player): Box | undefined {
  const a = p.attack
  if (!a || a.tick < a.wind || a.tick >= a.wind + a.active) return
  const r = activeReach(a)
  if (a.radial)
    return {
      x: p.x - r,
      y: p.y - (a.vertical < 0 ? r : 83),
      w: r * 2,
      h: a.vertical ? r + 60 : 95,
    }
  if (a.vertical)
    return {
      x: p.x - 43,
      y: a.vertical < 0 ? p.y - 44 - r : p.y - 36,
      w: 86,
      h: r + 29,
    }
  return { x: p.x + (p.face > 0 ? 0 : -r), y: p.y - 76, w: r, h: 72 }
}
export const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
