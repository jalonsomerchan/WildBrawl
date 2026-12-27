import { arcade, survival, route, solo } from '../../content/campaign'
import { hill, race, sudden, icon, powers, enabled } from '../simulation/arcade'
import { arc, specialEffect } from './special'
import {
  Application,
  Assets,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
  Texture,
} from 'pixi.js'
import { arenas, background, surface } from '../../content/arenas'
import { fighters } from '../../content/fighters'
import { colors } from '../../content/effects'
import { Game } from '../simulation'
import { clamp } from '../physics'
import { clips, frame } from '../animation'
import { activeReach, hit, hurt } from '../combat'
import { inputs } from '../input'
import { play } from '../../audio'
import { prefs, useUI } from '../../store'

export async function render(
  host: HTMLElement,
  g: Game,
  signal: AbortSignal,
  finish: () => void,
) {
  const app = new Application(),
    r = g.rules,
    arena = arenas[r.arena],
    opts = prefs()
  const roster =
    r.mode === survival
      ? fighters
      : fighters.filter((c) => g.players.some((p) => p.c.id === c.id))
  const urls = [
    background(arena.id),
    surface(arena.id),
    ...roster.map((f) => '/assets/fighters/' + f.id + '.webp'),
    ...(enabled(r) ? powers.map((_, i) => icon(i)) : []),
  ]
  await app.init({
    width: 1280,
    height: 720,
    resolution: opts.hq ? Math.min(1.5, devicePixelRatio) : 0.75,
    antialias: opts.hq,
    autoStart: false,
  })
  if (signal.aborted) {
    app.destroy()
    return
  }
  const assets = await Assets.load<Texture>(urls)
  if (signal.aborted) {
    app.destroy()
    return
  }
  host.prepend(app.canvas)
  const bg = app.stage.addChild(new Sprite(assets[urls[0]]))
  bg.anchor.set(0.5)
  bg.width = 1440
  bg.height = 810
  const world = app.stage.addChild(new Container())
  const floors = g.platforms.map((v, i) => {
    const s = world.addChild(new Sprite(assets[urls[1]]))
    s.anchor.x = 0.5
    s.width = v.w
    s.height = i ? 36 : 89
    s.y = v.y - 3
    return s
  })
  const tracks = new Graphics()
  world.addChild(tracks)
  const atlas = new Map(
    roster.map((c, i) => [
      c.id,
      Array.from(
        { length: 144 },
        (_, j) =>
          new Texture({
            source: assets[urls[i + 2]].source,
            frame: new Rectangle(
              (j % 8) * 160,
              Math.floor(j / 8) * 160,
              160,
              160,
            ),
          }),
      ),
    ]),
  )
  const views = g.players.map((p) => {
    const sprite = world.addChild(new Sprite())
    sprite.anchor.set(0.5, 1)
    const tag = world.addChild(
      new Text({
        text: (p.id < r.humans ? 'J' : 'CPU ') + (p.id + 1) + ' ▼',
        style: {
          fontFamily: 'Arial',
          fontWeight: '900',
          fontSize: 19,
          fill: colors[r.mode === 2 ? p.team : p.id],
          stroke: { color: 0x101539, width: 5 },
        },
      }),
    )
    tag.anchor.set(0.5, 1)
    const ghosts = Array.from({ length: 3 }, () =>
      world.addChildAt(new Sprite(), floors.length),
    )
    return { sprite, tag, ghosts }
  })
  const bursts = g.players.map(() => {
    const s = world.addChild(new Sprite())
    s.anchor.set(0.5)
    s.visible = false
    return { s, age: 24, fighter: '' }
  })
  const token = world.addChild(new Sprite())
  token.anchor.set(0.5)
  const fx = world.addChild(new Graphics())
  const particles = Array.from({ length: 120 }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    color: '',
  }))
  let next = 0,
    shake = 0,
    count = 180,
    acc = 0,
    previous = performance.now(),
    cx = 640,
    cy = 370,
    z = 1,
    raf = 0
  const banner = host.querySelector<HTMLElement>('.banner')!,
    notice = host.querySelector<HTMLElement>('.notice')!,
    timer = host.querySelector<HTMLElement>('.timer')!
  const hud = host.querySelectorAll<HTMLElement>('.hud article')
  if (r.randomArena && r.mode !== arcade) notice.textContent = arena.name
  let alertUntil = 0
  function tick() {
    if (count > 0) {
      inputs()
      if (count % 60 === 0) play('click')
      if (!--count) play('start')
      return
    }
    g.step(inputs())
    for (const b of bursts) b.age++
    for (const e of g.events) {
      const p = g.players[e.id]
      if (e.type === 'incoming') {
        notice.textContent = p.c.name + ' · Nivel ' + e.kind
        alertUntil = g.time + 75
        play('start', 1.25)
        continue
      }
      if (e.type === 'pickup' || e.type === 'block') {
        notice.textContent =
          p.c.name + ' · ' + (e.kind >= 0 ? powers[e.kind].name : '¡Bloqueo!')
        alertUntil = g.time + 60
        play(e.kind >= 0 ? 'start' : 'dash', 1.45)
      } else play(e.type, 1 / p.c.size)
      if (e.type === 'hit' || e.type === 'ko') shake = opts.shake ? 8 : 0
      if (e.type === 'ko') {
        const b = bursts[e.id]
        b.age = 0
        b.fighter = e.fighter
        b.s.position.set(
          clamp(e.x, cx - 500 / z, cx + 500 / z),
          clamp(e.y, cy - 240 / z, cy + 240 / z),
        )
        e.x = b.s.x
        e.y = b.s.y
        notice.textContent = p.c.name + ' • ¡Fuera!'
        alertUntil = g.time + 65
      }
      const dust = e.type === 'land' || e.type === 'jump'
      for (let i = 0; i < (opts.fx ? (e.type === 'hit' ? 25 : 10) : 3); i++) {
        const v = particles[next++ % particles.length],
          theta = Math.random() * Math.PI * 2,
          speed = 2 + Math.random() * (dust ? 4 : 12)
        Object.assign(v, {
          x: e.x,
          y: e.y - (dust ? 0 : 42),
          vx: Math.cos(theta) * speed,
          vy: Math.sin(theta) * speed - (dust ? 3 : 1),
          life: 13,
          color: dust || i % 3 === 0 ? '#ffffff' : p.c.color,
        })
      }
    }
    for (const v of particles)
      if (v.life > 0) {
        v.life--
        v.x += v.vx
        v.y += v.vy
        v.vy += 0.4
      }
    shake *= 0.74
  }
  function draw(u: number) {
    const active = g.players.filter((p) => p.lives && !p.wait)
    const xs = active.map((p) => p.x),
      ys = active.map((p) => p.y)
    const l = Math.min(440, ...xs),
      h = Math.max(840, ...xs),
      top = Math.min(295, ...ys),
      bottom = Math.max(540, ...ys)
    cx += ((l + h) / 2 - cx) * 0.1
    cy += ((top + bottom) / 2 - 56 - cy) * 0.1
    z +=
      (Math.min(
        arena.zoom * 1.24,
        1280 / (h - l + 290),
        720 / (bottom - top + 284),
      ) -
        z) *
      0.12
    bg.position.set(
      640 + clamp((640 - cx) * 0.17, -80, 80),
      360 + clamp((360 - cy) * 0.12, -45, 45),
    )
    world.pivot.set(cx, cy)
    world.position.set(
      640 + shake * Math.sin(g.time * 23 + g.freeze),
      360 + shake * Math.cos(g.time + g.freeze),
    )
    world.scale.set(z)
    floors.forEach((s, i) => (s.x = g.platforms[i].x))
    tracks.clear()
    fx.clear()
    if (r.mode === hill) {
      const color = g.owner < 0 ? '#ffe15a' : colors[g.owner]
      tracks.rect(522, 443, 236, 97).fill({ color, alpha: 0.15 })
      tracks
        .moveTo(522, 443)
        .lineTo(522, 540)
        .lineTo(758, 540)
        .lineTo(758, 443)
        .stroke({ color, width: 5 })
      for (const x of [522, 758])
        tracks.poly([x - 9, 438, x, 425, x + 9, 438, x, 451]).fill(color)
    }
    token.visible = !!g.pickup
    if (g.pickup) {
      const { x, y, kind, expires } = g.pickup
      token.texture = assets[icon(kind)]
      token.width = token.height = 57
      token.position.set(x, y + 5 * Math.sin(g.time * 0.095))
      token.alpha =
        expires - g.time < 90 ? 0.68 + 0.32 * Math.cos(g.time * 0.32) : 1
      tracks
        .circle(x, token.y, 35 + 3 * Math.sin(g.time * 0.11))
        .fill({ color: powers[kind].color, alpha: 0.3 })
        .stroke({ width: 2, color: 0xffffff })
    }
    g.players.forEach((p, i) => {
      const { sprite: s, tag, ghosts } = views[i],
        a = p.attack
      const ko = p.wait || !p.lives
      s.visible = !ko
      tag.visible = !ko
      if (i === 1 && solo(r.mode)) tag.text = 'NV. ' + g.enemyLevel + ' ▼'
      const frames = atlas.get(p.c.id)!
      const burst = bursts[i]
      burst.s.visible = burst.age < 24
      if (burst.s.visible) {
        burst.s.texture = atlas.get(burst.fighter)![
          clips.ko[Math.floor(burst.age / 3)]
        ]
        burst.s.alpha = 1 - burst.age / 24
        burst.s.scale.set(0.7 + burst.age / 32)
      }
      s.texture = frames[frame(p, g.time)]
      s.x = p.px + (p.x - p.px) * u
      s.y = p.py + (p.y - p.py) * u
      const scale = 0.69 * p.c.size
      s.scale.set(scale * p.face, scale)
      s.rotation =
        a?.kind === 3 && p.c.special.spin && hit(p) ? a.tick * 0.56 * p.face : 0
      s.anchor.y = s.rotation ? 0.5 : 1
      if (s.rotation) s.y -= 46
      s.alpha = p.dodge ? 0.48 : p.inv && g.time % 8 < 4 ? 0.65 : 1
      tag.position.set(p.x, p.y - 103 * p.c.size)
      ghosts.forEach((v, j) => {
        v.visible =
          opts.fx && s.visible && (!!p.dodge || Math.abs(p.vx) > 9 || !!p.lift)
        if (v.visible) {
          v.texture = s.texture
          v.scale.copyFrom(s.scale)
          v.anchor.copyFrom(s.anchor)
          v.rotation = s.rotation
          v.position.set(s.x - p.vx * (j + 1) * 1.3, s.y - p.vy * (j + 1))
          v.alpha = 0.27 - j * 0.074
          v.tint = p.c.color
        }
      })
      if (!ko && p.floor < 0) {
        for (let n = 0; n < 2; n++)
          tracks.circle(p.x - 6 + n * 12, p.y + 9, 4).fill({
            color: n === 0 ? 0xffffff : 0xffe041,
            alpha: (n === 0 ? p.jumps : !p.used) ? 1 : 0.22,
          })
      }
      if (p.floor >= 0 && !ko)
        tracks.ellipse(p.x, p.y, 40, 6).fill({ color: 0x101228, alpha: 0.4 })
      if (!ko && a?.guardLight && a.tick < a.wind) {
        arc(
          tracks,
          p.x,
          p.y - 48,
          64,
          p.face > 0 ? -1.4 : Math.PI - 1.4,
          p.face > 0 ? 1.4 : Math.PI + 1.4,
        ).stroke({ color: 0xffdc59, width: 5 + (3 * a.tick) / a.wind })
      }
      const box = hit(p)
      if (box) {
        if (opts.fx && a?.kind === 3) specialEffect(tracks, p)
        const angle = a?.vertical
          ? (Math.PI / 2) * a.vertical
          : p.face === 1
            ? 0
            : Math.PI
        const rad = activeReach(a!) * 0.91
        arc(
          tracks,
          p.x,
          p.y - 39,
          rad,
          angle - 1,
          angle + (a?.radial ? 5 : 1),
        ).stroke({ width: 13, color: p.c.color, alpha: 0.75 })
        arc(tracks, p.x, p.y - 39, rad + 6, angle - 0.82, angle + 1).stroke({
          width: 4,
          color: 0xffffff,
        })
      }
      if (r.debug && !ko)
        for (const b of [box, hurt(p)])
          if (b)
            fx.rect(b.x, b.y, b.w, b.h).fill({
              color: b === box ? 0xff1133 : 0x44ff99,
              alpha: 0.48,
            })
      const panel = hud[i],
        d = p.damage + '%',
        lives =
          r.mode === hill
            ? (p.control / 60).toFixed(1) + ' / 20 s'
            : r.mode === race
              ? p.kos + ' / 5 KO'
              : r.mode === 3
                ? '∞'
                : '♥ × ' + p.lives
      const buffs = panel.querySelector('strong')!
      const label = [p.shield, p.turbo, p.fury]
        .map((v, i) =>
          v ? powers[i + 1].name + ' ' + Math.ceil(v / 60) + 's' : '',
        )
        .filter(Boolean)
        .join(' · ')
      if (buffs.textContent !== label) buffs.textContent = label
      if (!ko && p.shield)
        tracks
          .circle(p.x, p.y - 48, 62)
          .fill({ color: 0x55ccff, alpha: 0.24 })
          .stroke({ color: 0x83eeff, width: 4 })
      if (!ko && (p.fury || p.turbo))
        tracks
          .ellipse(p.x, p.y, 51, 10)
          .stroke({ color: p.fury ? 0xff3e29 : 0xffe929, width: 6 })
      if (panel.querySelector('b')!.textContent !== d) {
        panel.querySelector('b')!.textContent = d
        panel.style.color =
          p.damage >= 100 ? '#ff6464' : p.damage >= 60 ? '#ffcf40' : 'white'
      }
      if (panel.querySelector('small')!.textContent !== lives)
        panel.querySelector('small')!.textContent = lives
      if (panel.dataset.id !== p.c.id) {
        panel.dataset.id = p.c.id
        panel.querySelector('img')!.src = '/assets/fighters/' + p.c.id + '.png'
        panel.querySelector('span')!.textContent = p.c.name
      }
    })
    for (const v of particles)
      if (v.life > 0)
        fx.moveTo(v.x, v.y)
          .lineTo(v.x - v.vx * 1.8, v.y - v.vy * 1.8)
          .stroke({ width: v.life * 0.48, color: v.color, alpha: v.life / 13 })
    const msg = count
      ? String(Math.ceil(count / 60))
      : g.time < 40
        ? '¡LUCHA!'
        : ''
    if (msg !== banner.textContent) {
      banner.textContent = msg
      banner.animate(
        [{ transform: 'scale(1.55)' }, { transform: 'scale(1)' }],
        240,
      )
    }
    if (g.time > alertUntil && notice.textContent) notice.textContent = ''
    const sec = Math.ceil(Math.abs((r.minutes * 3600 - g.time) / 60)),
      clock =
        r.mode === hill
          ? g.owner < 0
            ? g.contested
              ? 'ZONA EN DISPUTA'
              : 'CAPTURA EL CENTRO'
            : 'CONTROL · ' + (g.owner < r.humans ? 'J' : 'CPU ') + (g.owner + 1)
          : r.mode === race
            ? 'META · 5 KO'
            : r.mode === sudden
              ? 'MUERTE SÚBITA'
              : r.mode === arcade
                ? 'ARCADE · NIVEL ' + g.enemyLevel + ' / ' + route.length
                : r.mode === survival
                  ? 'NIVEL ' + g.enemyLevel + ' · ' + g.players[0].kos + ' KO'
                  : Math.floor(sec / 60) +
                    ':' +
                    String(sec % 60).padStart(2, '0')
    if (timer.textContent !== clock) timer.textContent = clock
    app.render()
  }
  function loop(now: number) {
    if (signal.aborted) return
    if (!useUI.getState().paused) {
      acc += Math.min(100, now - previous)
      while (acc >= 1000 / 60) {
        tick()
        acc -= 1000 / 60
      }
      draw((acc * 60) / 1000)
      if (g.winner >= 0) {
        banner.textContent = '¡FIN!'
        setTimeout(() => {
          if (!signal.aborted) finish()
        }, 650)
        return
      }
    }
    previous = now
    raf = requestAnimationFrame(loop)
  }
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(raf)
      app.destroy(true, { children: true })
      void Assets.unload(urls)
    },
    { once: true },
  )
  raf = requestAnimationFrame(loop)
}
