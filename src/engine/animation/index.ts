import type { Player } from '../simulation'
const row = (i: number) => Array.from({ length: 8 }, (_, n) => i + n)
export const clips = {
  idle: row(16),
  run: [4, ...row(24), 7],
  brake: [7, 3, 2, 1, 0],
  jump: [8, 32, 33, 34, 35],
  fall: [36, 37, 38, 39, 9],
  land: [2, 12, 1, 0],
  light: row(40),
  side: row(128),
  up: row(48),
  down: row(136),
  heavy: [1, 12, ...row(120), 1, 0],
  air: row(56),
  airSide: [8, ...row(128), 9],
  airUp: [8, ...row(48), 9],
  airDown: [8, ...row(56), 9],
  special: [1, 2, 12, ...row(64), 3, 1, 0],
  recover: row(96),
  dodge: row(80).slice(1, 7),
  hurt: [10, 88, 89, 90, 91],
  launch: [90, 91, 92, 93, 94, 95],
  ko: row(104),
  victory: [0, 1, ...row(72), 11, 11],
  defeat: row(112),
}
export function frame(p: Player, t: number) {
  const a = p.attack
  if (a) {
    const list =
      a.kind === 3
        ? clips.special
        : a.kind === 2
          ? clips.heavy
          : a.air
            ? a.vertical < 0
              ? clips.airUp
              : a.vertical
                ? clips.airDown
                : a.side
                  ? clips.airSide
                  : clips.air
            : a.vertical < 0
              ? clips.up
              : a.vertical
                ? clips.down
                : a.side
                  ? clips.side
                  : clips.light
    const u =
      a.tick < a.wind
        ? (0.4 * a.tick) / a.wind
        : a.tick < a.wind + a.active
          ? 0.4 + (0.32 * (a.tick - a.wind)) / a.active
          : 0.72 + (0.28 * (a.tick - a.wind - a.active)) / a.lag
    return list[Math.floor(u * list.length)]
  }
  if (p.stun) {
    const list = Math.abs(p.vx) > 12 ? clips.launch : clips.hurt
    return list[Math.floor(t / 2) % list.length]
  }
  if (p.dodge) return clips.dodge[6 - Math.ceil(p.dodge / 2)]
  if (p.lift) return clips.recover[Math.floor(((18 - p.lift) * 8) / 18)]
  if (p.floor < 0)
    return p.vy < 0
      ? clips.jump[Math.max(0, 4 - Math.floor(-p.vy / 4))]
      : clips.fall[Math.min(4, Math.floor(p.vy / 4))]
  if (p.land) return clips.land[Math.floor(((6 - p.land) * 4) / 6)]
  if (p.brake) return clips.brake[5 - p.brake]
  if (Math.abs(p.vx) > 1) return clips.run[Math.floor(t / 3) % 10]
  return clips.idle[Math.floor(t / 7) % 8]
}
