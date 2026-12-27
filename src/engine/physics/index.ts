import type { Player } from '../simulation'
import type { Platform } from '../../content/arenas'
export const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n))
export function move(p: Player, platforms: Platform[]) {
  p.x += p.vx
  p.vy = Math.min(19, p.vy + 0.68)
  const old = p.y
  p.y += p.vy
  p.floor = -1
  platforms.forEach(({ x, y, w }, i) => {
    if (
      i !== p.drop &&
      Math.abs(p.x - x) < w / 2 + 9 &&
      old <= y &&
      p.y >= y &&
      p.vy >= 0
    ) {
      p.floor = i
      p.y = y
      p.vy = 0
      p.jumps = 2
      p.used = false
    }
  })
  if (!p.dropTime) p.drop = -1
}
