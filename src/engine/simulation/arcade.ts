import type { Game, Player, Rules } from './index'

export const hill = 5,
  race = 6,
  sudden = 7
export const goal = 20 * 60,
  koGoal = 5
export const unlimited = (mode: number) =>
  mode === 3 || mode === hill || mode === race
export const objectives: Record<number, string> = {
  [hill]: 'Domina la zona central en solitario durante 20 s acumulados.',
  [race]: 'Consigue 5 KO antes que tus rivales. Reapariciones ilimitadas.',
  [sudden]: 'Una vida y 150 % de daño inicial. Sobrevive al último golpe.',
}
export const powers = [
  { name: 'Cura', detail: '−35 % de daño', color: '#46ff99' },
  { name: 'Escudo', detail: 'Bloquea un golpe · 10 s', color: '#56dcff' },
  { name: 'Turbo', detail: 'Velocidad +35 % · 8 s', color: '#ffd43e' },
  { name: 'Furia', detail: 'Daño +35 % · 8 s', color: '#ff6238' },
]
export const icon = (i: number) => '/assets/effects/power-' + i + '.png'
export const enabled = (r: Rules) =>
  r.powerups && !r.competitive && r.mode !== sudden
export type Pickup = { kind: number; x: number; y: number; expires: number }
export function collect(p: Player, kind: number) {
  if (kind === 0) p.damage = Math.max(0, p.damage - 35)
  else if (kind === 1) p.shield = 600
  else if (kind === 2) p.turbo = 480
  else p.fury = 480
}
export function updatePickup(g: Game) {
  if (!enabled(g.rules)) return
  if (g.pickup && g.time >= g.pickup.expires) g.pickup = undefined
  if (g.time >= g.nextPickup && !g.pickup) {
    const base = g.platforms[0]
    const side = g.dropIndex % 3
    const kind = (g.powerOffset + g.dropIndex++) % powers.length
    g.pickup = {
      kind,
      x: base.x + [0, -0.32, 0.32][side] * base.w,
      y: base.y - 47,
      expires: g.time + 540,
    }
    g.nextPickup = g.time + 660
  }
  const item = g.pickup
  if (!item) return
  const distance = (p: Player) => Math.hypot(p.x - item.x, p.y - 40 - item.y)
  const p = g.players
    .filter((p) => p.lives && !p.wait && !p.stun && distance(p) < 54)
    .sort((a, b) => distance(a) - distance(b))[0]
  if (!p) return
  collect(p, item.kind)
  g.emit('pickup', p, item.kind)
  g.pickup = undefined
}
export function objective(g: Game) {
  if (g.rules.mode === hill) {
    const occupants = g.players.filter(
      (p) => !p.wait && p.floor === 0 && Math.abs(p.x - 640) <= 118,
    )
    g.contested = occupants.length > 1
    g.owner = occupants.length === 1 ? occupants[0].id : -1
    if (g.owner !== -1 && ++occupants[0].control >= goal) g.winner = g.owner
  } else if (g.rules.mode === race) {
    const top = Math.max(...g.players.map((p) => p.kos))
    const leaders = g.players.filter((p) => p.kos === top)
    if (top >= koGoal && leaders.length === 1) g.winner = leaders[0].id
  }
}
