import { solo } from '../../content/campaign'
import { hill } from '../simulation/arcade'
import type { Game, Player } from '../simulation'
import * as key from '../input/actions'
// The curve keeps improving precision beyond the shortest reaction interval.
export function challenge(level: number) {
  const remaining = 1 / (1 + (level - 1) * 0.27)
  return {
    interval: Math.round(3 + 14 * remaining),
    error: 115 * remaining ** 1.65,
    evade: 0.64 - 0.59 * remaining,
    aggression: 1 - 0.56 * remaining,
  }
}
const presets = [
  { interval: 16, error: 112, evade: 0.07, aggression: 0.48 },
  { interval: 9, error: 58, evade: 0.24, aggression: 0.76 },
  { interval: 5, error: 18, evade: 0.49, aggression: 0.96 },
]
export function bot(g: Game, p: Player) {
  const d = solo(g.rules.mode)
    ? challenge(g.enemyLevel)
    : presets[g.rules.level]
  if ((g.time + p.id * 5) % d.interval) return p.prev & 15
  const t = g.players
    .filter((q) => q.lives && q.team !== p.team && !q.wait)
    .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]
  const base = g.platforms[0]
  const outside = Math.abs(p.x - 640) > base.w / 2 - 24
  const hold = g.rules.mode === hill
  const seek =
    g.pickup &&
    !hold &&
    (!t || Math.abs(t.x - p.x) > 125) &&
    (g.pickup.kind !== 0 || p.damage > 0)
  const tx = outside
    ? 640
    : seek
      ? g.pickup!.x
      : hold && (!t || Math.abs(t.x - 640) > 118)
        ? 640
        : !t
          ? 640
          : t.x + (g.random() - 0.5) * d.error
  const dx = tx - p.x,
    dy = (seek || (hold && p.floor > 0) ? 540 : (t?.y ?? 540)) - p.y
  let mask =
    Math.abs(dx) > 39 || dx * p.face < 0 ? (dx > 0 ? key.right : key.left) : 0
  if (
    p.vy >= 0 &&
    ((outside && p.y > 470) || (!outside && dy < -92 && g.random() < 0.54))
  )
    mask |= p.jumps ? key.jump : key.recover
  if (hold && p.floor > 0) mask |= key.down
  if (!outside && t && !seek && (!hold || Math.abs(t.x - p.x) < 135)) {
    if (dy > 100 && p.floor > 0) mask |= key.down
    if (Math.abs(dx) < 93 && Math.abs(dy) < 115) {
      if (t.attack && g.random() < d.evade) mask |= key.dodge
      else if (g.random() < d.aggression)
        mask |=
          (dy < -54 ? key.up : dy > 60 ? key.down : 0) |
          (g.random() < 0.38
            ? key.light
            : g.random() < 0.55
              ? key.heavy
              : key.special)
    } else if (Math.abs(dx) < 177 && g.random() < 0.24) mask |= key.special
  }
  return mask
}
