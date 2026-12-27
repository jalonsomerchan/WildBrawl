import { it, expect } from 'vitest'
import { arcade, survival, route } from '../content/campaign'
import { Game, defaults } from '../engine/simulation'
import { challenge } from '../engine/ai'
import { fighters } from '../content/fighters'
import { record } from '../persistence'
import { prefs } from '../store'

it('Arcade conserva el máximo por luchador tras derrotas y repeticiones', () => {
  const run = (stage: number, hero = 0) =>
    new Game({ ...defaults, mode: arcade, stage, picks: [hero, 1, 2, 3] })
  expect(new Set(route.map((s) => s.arena)).size).toBe(8)
  expect(new Set(route.map((s) => s.opponent)).size).toBe(8)
  for (const [stage, level] of route.entries()) {
    const g = run(stage)
    expect(g.rules.arena).toBe(level.arena)
    expect(g.players[1].c).toBe(fighters[level.opponent])
    expect(g.players[1].lives).toBe(level.lives)
    expect(g.players[0].lives).toBe(3)
    expect(g.enemyLevel).toBe(stage + 1)
    while (g.players[1].lives) {
      Object.assign(g.players[1], { wait: 0, y: 1400, last: 0 })
      g.step([])
    }
    expect(g.winner).toBe(0)
    record(g)
    expect(prefs().cleared.chispa).toBe(stage + 1)
  }
  const lost = run(0)
  Object.assign(lost.players[0], { lives: 1, y: 1300 })
  lost.step([])
  expect(lost.winner).toBe(1)
  record(lost)
  expect(prefs().cleared.chispa).toBe(route.length)
  expect(prefs().cleared.bruno).toBeUndefined()
})
it('Supervivencia sube de nivel con cada KO sin curar al jugador', () => {
  const g = new Game({ ...defaults, mode: survival })
  const hero = g.players[0]
  hero.damage = 71
  const seen = new Set()
  for (let n = 0; n < 24; n++) {
    const before = g.players[1]
    expect(before.c).not.toBe(hero.c)
    seen.add(before.c.id)
    before.last = 0
    before.y = 1200
    g.step([])
    expect(g.players[1].c).not.toBe(before.c)
    expect(g.enemyLevel).toBe(n + 2)
    expect(g.players[1].lives).toBe(1)
    expect(hero.damage).toBe(71)
    expect(hero.kos).toBe(n + 1)
    expect(g.winner).toBe(-1)
    for (let i = 0; i < 75; i++) g.step([])
    expect(g.players[1].wait).toBe(0)
  }
  expect(seen.size).toBe(fighters.length - 1)
  Object.assign(hero, { lives: 1, y: 1300 })
  g.step([])
  expect(g.winner).toBe(1)
  record(g)
  expect(prefs().bestKO).toBe(24)
})
it('una caída sin atacante no da nivel y el último doble KO termina la partida', () => {
  const g = new Game({ ...defaults, mode: survival, lives: 1 })
  g.players[1].y = 1250
  g.step([])
  expect(g.enemyLevel).toBe(1)
  expect(g.players[0].kos).toBe(0)
  for (const p of g.players)
    Object.assign(p, { y: 1250, wait: 0, last: 1 - p.id })
  g.step([])
  expect(g.winner).toBe(1)
})
it('cada nivel mejora decisiones y precisión con tiempo de reacción limitado', () => {
  for (let n = 1; n < 500; n++) {
    const current = challenge(n),
      next = challenge(n + 1)
    expect(next.error).toBeLessThan(current.error)
    expect(next.evade).toBeGreaterThan(current.evade)
    expect(next.aggression).toBeGreaterThan(current.aggression)
    expect(next.interval).toBeLessThanOrEqual(current.interval)
    expect(next.interval).toBeGreaterThanOrEqual(3)
  }
})
