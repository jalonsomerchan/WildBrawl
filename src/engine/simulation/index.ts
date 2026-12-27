import {
  arcade,
  survival,
  solo,
  route,
  nextOpponent,
} from '../../content/campaign'
import {
  enabled,
  objective,
  updatePickup,
  unlimited,
  sudden,
  type Pickup,
} from './arcade'
import { fighters } from '../../content/fighters'
import { arenas, type Platform } from '../../content/arenas'
import { attack } from '../../content/attacks'
import { move, clamp } from '../physics'
import { hit, hurt, overlaps } from '../combat'
import * as k from '../input/actions'
import { bot } from '../ai'
export const modes = [
  'Combate rápido',
  'Multijugador local',
  'Equipos 2v2',
  'Entrenamiento',
  'Supervivencia',
  'Rey de la colina',
  'Carrera de KO',
  'Muerte súbita',
  'Arcade',
]
export const defaults = {
  mode: 0,
  stage: 0,
  arena: 0,
  randomArena: false,
  lives: 3,
  minutes: 0,
  count: 2,
  humans: 1,
  level: 1,
  competitive: false,
  powerups: false,
  debug: false,
  picks: [0, 1, 2, 3],
}
export type Rules = typeof defaults
export function spawn(r: Rules, id: number) {
  const x = arenas[r.arena].spawns[id]
  return {
    id,
    c: fighters[r.picks[id]],
    team: r.mode === 2 ? id % 2 : id,
    x,
    y: 540,
    px: x,
    py: 540,
    vx: 0,
    vy: 0,
    face: x < 640 ? 1 : -1,
    lives: r.mode === sudden ? 1 : r.lives,
    control: 0,
    shield: 0,
    turbo: 0,
    fury: 0,
    damage: r.mode === sudden ? 150 : 0,
    kos: 0,
    dealt: 0,
    last: -1,
    death: 0,
    wait: 0,
    inv: 0,
    stun: 0,
    dodge: 0,
    cool: 0,
    floor: 0,
    drop: -1,
    dropTime: 0,
    jumps: 2,
    used: false,
    prev: 0,
    buffer: 0,
    ttl: 0,
    chain: 0,
    combo: 0,
    land: 0,
    brake: 0,
    lift: 0,
    attack: undefined as ReturnType<typeof attack> | undefined,
  }
}
export type Player = ReturnType<typeof spawn>
export class Game {
  rules: Rules
  players: Player[]
  platforms: Platform[]
  seed = 771
  time = 0
  freeze = 0
  winner = -1
  wave = 1
  get enemyLevel() {
    return this.rules.mode === arcade
      ? this.rules.stage + 1
      : this.players[0].kos + 1
  }
  contested = false
  owner = -1
  pickup?: Pickup
  nextPickup = 240
  dropIndex = 0
  powerOffset = 0
  events: {
    type: string
    x: number
    y: number
    id: number
    kind: number
    fighter: string
  }[] = []
  constructor(input: Rules) {
    const r = { ...input, stage: input.stage ?? 0, picks: [...input.picks] }
    if (solo(r.mode)) {
      r.count = 2
      r.humans = 1
      r.minutes = 0
      if (r.mode === arcade) {
        const stage = route[r.stage]
        r.picks[1] = stage.opponent
        r.arena = stage.arena
        r.lives = 3
      } else r.picks[1] = nextOpponent(r.picks[0], 0)
    }
    this.rules = r
    this.platforms = arenas[r.arena].platforms.map((v) => ({ ...v }))
    this.players = Array.from(
      { length: r.mode === 2 ? 4 : r.mode === 3 ? 2 : r.count },
      (_, i) => spawn(r, i),
    )
    if (r.mode === survival) this.players[1].lives = 1
    if (r.mode === arcade) this.players[1].lives = route[r.stage].lives
  }
  toggleDebug() {
    this.rules.debug = !this.rules.debug
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  emit(type: string, p: Player, kind = -1) {
    this.events.push({ type, x: p.x, y: p.y, id: p.id, kind, fighter: p.c.id })
  }
  step(inputs: number[]) {
    this.events.length = 0
    if (this.winner >= 0) return
    if (this.freeze) {
      this.players.forEach((p, i) => {
        const next = inputs[i] || 0
        if (i < this.rules.humans && next & ~p.prev & 1008) {
          p.buffer = next & ~p.prev & 1008
          p.ttl = 8
          p.prev = next
        }
      })
      this.freeze--
      return
    }
    if (!this.time && enabled(this.rules))
      this.powerOffset = Math.floor(this.random() * 4)
    this.time++
    const r = this.rules,
      a = arenas[r.arena]
    if (!r.competitive)
      this.platforms.forEach((v, i) => {
        if (!v.travel) return
        const x = a.platforms[i].x + v.travel * Math.sin(this.time / 87)
        for (const p of this.players) if (p.floor === i) p.x += x - v.x
        v.x = x
      })
    const masks = this.players.map((p) =>
      p.id < r.humans ? inputs[p.id] || 0 : r.mode === 3 ? 0 : bot(this, p),
    )
    for (const p of this.players) {
      p.px = p.x
      p.py = p.y
      if (!p.lives) continue
      if (p.wait) {
        if (!--p.wait) p.inv = 106
        continue
      }
      this.update(p, masks[p.id])
      if (
        p.x < -a.limit ||
        p.x > 1280 + a.limit ||
        p.y > 720 + a.limit ||
        p.y < -a.limit - 150
      ) {
        this.emit('ko', p)
        if (p.last >= 0) this.players[p.last].kos++
        if (!unlimited(r.mode)) p.lives--
        p.death = this.time
        if (p.lives)
          Object.assign(p, spawn(r, p.id), {
            lives: p.lives,
            kos: p.kos,
            control: p.control,
            dealt: p.dealt,
            y: 170,
            py: 170,
            wait: 47,
            floor: -1,
          })
        else p.death = this.time
      }
    }
    updatePickup(this)
    const strikes = this.players.map((p) => ({
      p,
      box: hit(p),
      attack: p.attack,
    }))
    for (const { p, box, attack: a } of strikes) {
      if (!p.lives || !box || !a) continue
      for (const q of this.players) {
        if (
          !q.lives ||
          q.team === p.team ||
          q.wait ||
          q.inv ||
          q.dodge ||
          a.hit & (1 << q.id) ||
          !overlaps(box, hurt(q))
        )
          continue
        a.hit |= 1 << q.id
        if (
          a.kind === 1 &&
          q.attack?.guardLight &&
          q.attack.tick < q.attack.wind
        ) {
          this.emit('block', q)
          continue
        }
        if (q.shield) {
          q.shield = 0
          q.inv = 12
          this.emit('block', q)
          continue
        }
        const dmg = Math.round(a.damage * (p.fury ? 1.35 : 1))
        q.damage += dmg
        p.dealt += dmg
        q.last = p.id
        const force =
          (3.6 +
            dmg * 0.32 +
            q.damage * (a.kind === 1 && a.combo < 2 ? 0.065 : 0.146)) /
          q.c.weight
        q.vx =
          (a.radial ? Math.sign(q.x - p.x) || p.face : p.face) *
          force *
          (a.vertical ? 0.42 : 1)
        q.vy =
          force *
          (a.vertical === 1 && q.floor < 0
            ? 1
            : a.vertical === -1
              ? -1.24
              : -(a.launch || 0.66))
        q.stun = Math.min(35, Math.round(6 + force * 0.95))
        q.inv = q.stun + 3
        q.attack = undefined
        q.lift = 0
        this.freeze = a.kind === 1 ? 3 : 5
        this.emit('hit', q)
      }
    }
    objective(this)
    if (this.winner >= 0) return
    const alive = this.players.filter((p) => p.lives)
    if (r.mode === survival) {
      const [hero, enemy] = this.players
      if (!hero.lives) {
        this.winner = 1
        return
      }
      if (!enemy.lives) {
        this.wave++
        const rival = nextOpponent(r.picks[0], hero.kos)
        const next = spawn(r, 1)
        if (hero.x > 640) {
          next.x = next.px = a.spawns[0]
          next.face = 1
        }
        this.players[1] = { ...next, c: fighters[rival], lives: 1, wait: 75 }
        hero.last = -1
        this.emit('incoming', this.players[1], this.enemyLevel)
      }
      return
    }
    if (r.mode === arcade && !this.players[0].lives) {
      this.winner = 1
      return
    }
    if (
      new Set(alive.map((p) => p.team)).size <= 1 ||
      (r.minutes && this.time >= 3600 * r.minutes)
    ) {
      const score = (p: Player) =>
        this.players
          .filter((q) => q.team === p.team)
          .reduce((s, q) => s + q.lives * 10000 - q.damage + q.kos, 0)
      this.winner = [...this.players].sort((a, b) => score(b) - score(a))[0].id
    }
  }
  update(p: Player, mask: number) {
    const { pressed, released } = k.edges(mask, p.prev)
    p.prev = mask
    const x = k.axis(mask, k.left, k.right),
      y = k.axis(mask, k.up, k.down),
      ground = p.floor >= 0,
      c = p.c
    for (const key of [
      'inv',
      'shield',
      'turbo',
      'fury',
      'cool',
      'stun',
      'dodge',
      'chain',
      'dropTime',
      'land',
      'brake',
      'lift',
    ] as const)
      if (p[key]) p[key]--
    if (pressed & 1008) {
      p.buffer = pressed & 1008
      p.ttl = 7
    }
    if (p.ttl && !--p.ttl) p.buffer = 0
    if (
      p.attack &&
      ++p.attack.tick >= p.attack.wind + p.attack.active + p.attack.lag
    )
      p.attack = undefined
    if (!p.stun && !p.dodge && !p.attack) {
      if (x && p.face !== x && ground) p.brake = 5
      if (x) p.face = x
      if (ground && pressed & k.down && p.floor > 0) {
        p.drop = p.floor
        p.dropTime = 12
        p.y += 2
      }
      const b = p.buffer
      if (b & k.dodge && !p.cool) {
        p.dodge = 12
        p.cool = 54
        p.vx = x * 11
        p.vy = y * 7
        p.buffer = 0
        this.emit('dash', p)
      } else if (
        (b & k.recover || (b & k.jump && !p.jumps)) &&
        !p.used &&
        !ground
      ) {
        p.vy = -c.lift
        p.used = true
        p.lift = 18
        p.buffer = 0
        this.emit('jump', p)
      } else if (b & k.jump && p.jumps) {
        p.vy = -c.jump
        p.jumps--
        p.buffer = b & 224
        this.emit('jump', p)
      } else if (b & 224) {
        const kind = b & k.special ? 3 : b & k.heavy ? 2 : 1
        p.combo = kind === 1 && p.chain ? (p.combo + 1) % 3 : 0
        p.chain = kind === 1 ? 33 : 0
        p.attack = attack(c, kind, y, !!x, !ground, p.combo)
        p.buffer = 0
        p.inv = 0
      }
    }
    if (!p.stun && !p.dodge) {
      const a = p.attack
      const target = x * c.speed * (p.turbo ? 1.35 : 1) * (a ? 0.32 : 1)
      p.vx += clamp(target - p.vx, -c.accel, c.accel)
      if (released & k.jump && p.vy < -9 && !p.lift) p.vy *= 0.63
      if (y > 0 && !ground && !a) p.vy += 0.72
      if (a && a.tick === a.wind) {
        p.vx = p.face * a.dash
        if (a.rise) p.vy = a.vertical === 1 ? a.rise : -a.rise
        this.emit(a.kind === 3 ? 'special' : 'swing', p)
      }
    } else if (p.stun) p.vx *= 0.979
    move(p, this.platforms)
    if (!ground && p.floor >= 0) {
      p.land = 6
      p.lift = 0
      this.emit('land', p)
    }
    if (ground && p.floor < 0 && p.jumps === 2) p.jumps = 1
  }
}
