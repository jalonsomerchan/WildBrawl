import { describe, it, expect } from 'vitest'
import { Game, defaults } from '../engine/simulation'
import { fighters } from '../content/fighters'
import { arenas } from '../content/arenas'
import { clips, frame } from '../engine/animation'
import * as k from '../engine/input/actions'
const local = { ...defaults, humans: 2 }
function advance(g: Game, n: number, mask = 0) {
  for (let i = 0; i < n; i++) g.step([mask])
}
describe('contenido', () => {
  it('IDs, geometría, fotogramas y atributos válidos', () => {
    expect(new Set([...arenas, ...fighters].map((c) => c.id)).size).toBe(
      arenas.length + fighters.length,
    )
    for (const a of arenas) {
      expect(
        a.spawns.every((x) => Math.abs(x - 640) < a.platforms[0].w / 2),
      ).toBe(true)
      expect(a.platforms.every((p) => p.y > 0 && p.y <= 540 && p.w > 90)).toBe(
        true,
      )
    }
    for (const c of fighters)
      expect(
        c.jump > 0 && c.lift > 0 && c.special.active > 0 && c.weight > 0,
      ).toBe(true)
    for (const list of Object.values(clips))
      expect(list.every((n) => n >= 0 && n < 144)).toBe(true)
  })
  for (const [arena, map] of arenas.entries())
    for (const [i, c] of fighters.entries()) {
      it(map.id + ' ' + c.id + ' recuperación desde ambos bordes', () => {
        for (const sign of [-1, 1]) {
          const g = new Game({ ...local, arena, picks: [i, 1] }),
            p = g.players[0]
          Object.assign(p, {
            x: 640 + sign * (map.platforms[0].w / 2 + 68),
            floor: -1,
            y: 617,
            jumps: 0,
          })
          const dir = sign > 0 ? k.left : k.right
          g.step([dir | k.recover])
          expect(p.used).toBe(true)
          advance(g, 26, dir)
          advance(g, 65)
          expect(p.floor).toBeGreaterThanOrEqual(0)
          expect(p.lives).toBe(3)
        }
      })
      for (const [j, t] of fighters.entries())
        it(map.id + ' ' + c.id + ' vs ' + t.id, () => {
          const g = new Game({
            ...defaults,
            humans: 0,
            arena,
            picks: [i, j],
            level: j % 3,
          })
          advance(g, 540)
          for (const p of g.players) {
            expect(Number.isFinite(p.x + p.y + p.damage)).toBe(true)
            expect(frame(p, g.time)).toBeTypeOf('number')
          }
        })
    }
})
it('determinismo de 2 a 4 jugadores y actividad de IA', () => {
  for (const count of [2, 3, 4]) {
    const r = { ...defaults, count, humans: 0 }
    const a = new Game(r),
      b = new Game(r)
    advance(a, 1800)
    advance(b, 1800)
    expect(a.players).toEqual(b.players)
    expect(a.players.some((p) => p.dealt > 0)).toBe(true)
  }
})
it('doble salto, caída y esquiva', () => {
  const g = new Game(local),
    p = g.players[0]
  g.step([k.jump])
  expect(p.y).toBeLessThan(540)
  advance(g, 10)
  g.step([k.jump])
  expect(p.jumps).toBe(0)
  Object.assign(p, { x: 394, y: 398, floor: 1, vy: 0 })
  g.step([k.down])
  expect(p.y).toBeGreaterThan(398)
  g.step([k.dodge])
  expect(p.dodge).toBeGreaterThan(0)
})
it('ataque respeta preparación, un impacto, retroceso y combo', () => {
  const test = (damage: number) => {
    const g = new Game(local),
      [p, q] = g.players
    q.x = p.x + 50
    q.damage = damage
    advance(g, 4, k.light)
    expect(q.damage).toBe(damage)
    advance(g, 1)
    const force = q.vx
    expect(force).toBeGreaterThan(0)
    advance(g, 18)
    expect(q.damage).toBe(damage + 6)
    g.step([k.light])
    expect(p.combo).toBe(1)
    return force
  }
  expect(test(80)).toBeGreaterThan(test(0))
})
it('eliminación, invulnerabilidad, último en pie, oleadas', () => {
  const g = new Game({ ...local, lives: 2 }),
    p = g.players[0]
  p.y = 1300
  g.step([])
  expect(p.lives).toBe(1)
  advance(g, 48)
  expect(p.inv).toBeGreaterThan(0)
  p.x = -500
  g.step([])
  expect(g.winner).toBe(1)
  const h = new Game({ ...defaults, mode: 4 })
  h.players[1].y = 1300
  h.step([])
  expect(h.wave).toBe(2)
})
it('equipos sin fuego amigo y plataformas competitivas', () => {
  const g = new Game({
    ...local,
    mode: 2,
    humans: 4,
    arena: 2,
    competitive: true,
  })
  g.players[2].x = g.players[0].x + 40
  advance(g, 35, k.heavy)
  expect(g.players[2].damage).toBe(0)
  expect(g.platforms).toEqual(arenas[2].platforms)
})
it('pone en cola un golpe aéreo al saltar y atacar simultáneamente', () => {
  const g = new Game(local)
  g.step([k.right | k.jump | k.light])
  g.step([k.right])
  expect(g.players[0].attack?.air).toBe(true)
})
it('tiempo y equipos', () => {
  const g = new Game({ ...local, minutes: 1, mode: 2, humans: 4 })
  g.players[1].damage = 42
  advance(g, 3600)
  expect(g.players[g.winner].team).toBe(0)
})
describe('especiales y arenas de la ampliación', () => {
  const duel = (name: string) =>
    new Game({ ...local, picks: [fighters.findIndex((f) => f.id === name), 0] })
  it('la ola alcanza al objetivo al final y solo golpea una vez', () => {
    const g = duel('marea'),
      [p, q] = g.players
    q.x = p.x + 180
    advance(g, p.c.special.wind + 1, k.special)
    expect(q.damage).toBe(0)
    advance(g, 20)
    expect(q.damage).toBe(15)
  })
  it('la patada eleva a los dos combatientes', () => {
    const g = duel('nube'),
      [p, q] = g.players
    q.x = p.x + 45
    advance(g, p.c.special.wind + 1, k.special)
    expect(p.vy).toBeLessThan(-10)
    expect(q.vy).toBeLessThan(-6)
  })
  it('la armadura bloquea un ligero durante la carga, pero no un fuerte', () => {
    for (const mask of [k.light, k.heavy]) {
      const g = duel('roca'),
        [p, q] = g.players
      q.x = p.x + 48
      if (mask === k.heavy) {
        g.step([0, k.heavy])
        advance(g, 9)
      }
      g.step([k.special, mask])
      advance(g, 6)
      expect(p.damage > 0).toBe(mask === k.heavy)
    }
  })
  for (const [arena, map] of arenas.entries())
    if (map.platforms.some((p) => p.travel)) {
      it(map.name + ' respeta el modo competitivo', () => {
        for (const competitive of [true, false]) {
          const g = new Game({ ...local, arena, competitive })
          advance(g, 115)
          expect(g.platforms.some((v, i) => v.x !== map.platforms[i].x)).toBe(
            !competitive,
          )
        }
      })
    }
})
