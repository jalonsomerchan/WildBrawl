import { expect, it } from 'vitest'
import { defaults, Game } from '../engine/simulation'
import { hill, race, sudden, collect, goal } from '../engine/simulation/arcade'
import { light, right } from '../engine/input/actions'
const local = { ...defaults, humans: 2 }
function advance(g: Game, steps: number, keys = 0) {
  for (let i = 0; i < steps; i++) g.step([keys])
}
it('rotación de objetos, caducidad y recogida exclusiva', () => {
  const g = new Game({ ...local, powerups: true })
  advance(g, 240)
  const item = g.pickup!
  expect(item.x).toBe(640)
  for (const p of g.players) p.x = 640
  g.step([])
  expect(g.pickup).toBeUndefined()
  expect(g.events.filter((e) => e.type === 'pickup')).toHaveLength(1)
  advance(g, 659)
  expect(g.pickup?.kind).toBe((item.kind + 1) % 4)
  advance(g, 540)
  expect(g.pickup).toBeUndefined()
})
it('respeta la configuración de objetos', () => {
  for (const r of [
    { competitive: true },
    { mode: sudden },
    { powerups: false },
  ]) {
    const g = new Game({ ...local, powerups: true, ...r })
    advance(g, 300)
    expect(g.pickup).toBeUndefined()
  }
})
it('cura hasta cero y aumenta la velocidad temporalmente', () => {
  const g = new Game(local),
    p = g.players[0]
  p.damage = 80
  collect(p, 0)
  expect(p.damage).toBe(45)
  collect(p, 0)
  collect(p, 0)
  expect(p.damage).toBe(0)
  collect(p, 2)
  advance(g, 12, right)
  expect(p.vx).toBeCloseTo(p.c.speed * 1.35)
  advance(g, 468)
  expect(p.turbo).toBe(0)
})
it('escudo bloquea una vez y furia potencia el siguiente ataque', () => {
  const g = new Game(local),
    [p, q] = g.players
  q.x = p.x + 50
  collect(q, 1)
  collect(p, 3)
  advance(g, 6, light)
  expect(q.shield).toBe(0)
  expect(q.damage).toBe(0)
  advance(g, 20)
  advance(g, 6, light)
  expect(q.damage).toBe(8)
})
it('zona disputada, progreso conservado y victoria', () => {
  const g = new Game({ ...local, mode: hill }),
    [p, q] = g.players
  p.x = q.x = 640
  advance(g, 10)
  expect(p.control).toBe(0)
  q.x = 900
  advance(g, goal - 1)
  expect(g.winner).toBe(-1)
  p.y = 1400
  g.step([])
  expect(p.control).toBe(goal - 1)
  advance(g, 48)
  Object.assign(p, { x: 640, y: 540, vy: 0 })
  g.step([])
  expect(g.winner).toBe(0)
})
it('carrera de KO con reaparición y sin puntos por caídas propias', () => {
  const g = new Game({ ...local, mode: race, lives: 1 }),
    [p, q] = g.players
  for (let i = 0; i <= 5; i++) {
    q.last = i ? 0 : -1
    q.y = 1200
    g.step([])
    expect(p.kos).toBe(i)
    expect(q.lives).toBe(1)
    expect(g.winner).toBe(i === 5 ? 0 : -1)
    advance(g, 48)
  }
})
it('muerte súbita termina con una caída en duelo', () => {
  const g = new Game({ ...local, mode: sudden })
  expect(g.players.every((p) => p.damage === 150 && p.lives === 1)).toBe(true)
  g.players[1].y = 1300
  g.step([])
  expect(g.winner).toBe(0)
})
for (const mode of [hill, race, sudden])
  for (const count of [2, 3, 4]) {
    it('IA completa el modo ' + mode + ' con ' + count + ' jugadores', () => {
      const g = new Game({
        ...defaults,
        mode,
        count,
        powerups: true,
        humans: 0,
      })
      for (let i = 0; i < 36000 && g.winner < 0; i++) g.step([])
      expect(g.winner).toBeGreaterThanOrEqual(0)
    })
  }
