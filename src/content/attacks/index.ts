import type { Fighter } from '../fighters'
export function attack(
  c: Fighter,
  kind: number,
  vertical: number,
  side: boolean,
  air: boolean,
  combo: number,
) {
  const heavy = kind === 2,
    special = kind === 3,
    s = c.special
  const [wind, active, lag, damage, reach] = special
    ? [s.wind, s.active, s.lag, s.damage, s.reach]
    : heavy
      ? [15, 6, 23, 19, 97]
      : combo === 2
        ? [6, 5, 16, 11, 86]
        : [4, 4, 10, 6, 69]
  return {
    kind,
    vertical,
    side,
    air,
    combo,
    wind: wind + Number(air),
    active,
    lag,
    damage: (damage + Number(side) + Number(air)) * c.power,
    reach: reach * c.reach,
    startingReach: special ? (s.startingReach ?? 1) : 1,
    launch: special ? (s.launch ?? 0) : 0,
    guardLight: special && !!s.guardLight,
    radial: special && s.radial,
    dash: special ? s.dash : side ? 3 : 1,
    rise: special ? s.rise : 0,
    tick: 0,
    hit: 0,
  }
}
