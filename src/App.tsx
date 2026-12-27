import { arcade, survival, solo, route } from './content/campaign'
import { Campaign, RunResult } from './screens/Campaign'
import { Joystick } from 'lucide-react'
import {
  hill,
  race,
  sudden,
  objectives,
  icon,
  powers,
  enabled,
} from './engine/simulation/arcade'
import { useState, useEffect, useCallback } from 'react'
import { motion } from 'motion/react'
import {
  Shuffle,
  Swords,
  Crown,
  Crosshair,
  Skull,
  ChevronRight,
  Settings as Gear,
  Volume2,
  VolumeX,
  Maximize,
  ArrowLeft,
  Trophy,
  Gamepad2,
  Users,
  Target,
  Shield,
  Flame,
  Dumbbell,
  PawPrint,
  Keyboard,
  RotateCcw,
} from 'lucide-react'
import { fighters, portrait } from './content/fighters'
import { arenas, background, surface } from './content/arenas'
import { modes, type Rules, type Game } from './engine/simulation'
import { clips } from './engine/animation'
import { usePrefs, useUI, set, go, prefs } from './store'
import { Settings } from './screens/Settings'
import { Fight } from './screens/Fight'
import { play } from './audio'
import { padName } from './engine/input'
import './App.css'
const update = (delta: Partial<Rules>) =>
  set({ rules: { ...prefs().rules, ...delta } })
function Pose({
  id,
  clip = 'idle',
}: {
  id: string
  clip?: keyof typeof clips
}) {
  const frames = clips[clip]
  return (
    <motion.div
      className="pose"
      style={{ backgroundImage: 'url(/assets/fighters/' + id + '.webp)' }}
      animate={{
        backgroundPosition: frames.map(
          (n) =>
            ((n % 8) * 100) / 7 + '% ' + (Math.floor(n / 8) * 100) / 17 + '%',
        ),
      }}
      transition={{
        duration: frames.length * 0.115,
        ease: () => 0,
        repeat: Infinity,
      }}
    />
  )
}
const titles: Record<string, string> = {
  mode: 'Modo de juego',
  campaign: 'Arcade',
  rules: 'Reglas del combate',
  picks: 'Elige a tu luchador',
  maps: 'Elige escenario',
  stats: 'Luchadores',
  settings: 'Ajustes',
  results: 'Resultados',
}
const back: Record<string, string> = {
  rules: 'mode',
  campaign: 'picks',
  picks: 'rules',
  maps: 'picks',
}
function App() {
  const { page, device, pads } = useUI(),
    { rules: r, volume, stats, pad, bestKO } = usePrefs()
  const [slot, choose] = useState(0),
    [result, save] = useState<Game>()
  const finish = useCallback((g: Game) => {
    save(g)
    go('results')
  }, [])
  const home = page === 'home',
    padMode = device === 'pad'
  const selectMode = (mode: number) => {
    update({
      mode,
      stage: 0,
      powerups: r.powerups ?? true,
      count: mode === 2 ? 4 : 2,
      humans: mode === 1 ? 2 : 1,
      minutes: 0,
      debug: false,
    })
    choose(0)
    go(mode === arcade ? 'picks' : 'rules')
  }
  const count = r.count
  const [profile, inspect] = useState(0)
  const active = fighters[page === 'stats' ? profile : r.picks[slot]]
  const cycle = (label: string, value: string | number, fn: () => void) => (
    <button onClick={fn}>
      {label} <em>{value} ›</em>
    </button>
  )
  useEffect(() => {
    if (page === 'home' && sessionStorage.getItem('wild-update')) {
      sessionStorage.removeItem('wild-update')
      location.reload()
    }
    if (page !== 'fight')
      document
        .querySelector<HTMLButtonElement>('.primary')
        ?.focus({ preventScroll: true })
  }, [page])
  return (
    <main
      className={home ? 'home' : ''}
      onClickCapture={(e) => {
        if ((e.target as Element).closest('button')) play('click')
      }}
    >
      {page === 'fight' ? (
        <Fight finish={finish} />
      ) : (
        <>
          {home && (
            <>
              <div className="art" />
              <div className="motes">
                {Array.from({ length: 18 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      left: ((i * 37) % 100) + '%',
                      top: ((i * 73) % 100) + '%',
                      animationDelay: -i * 0.61 + 's',
                    }}
                  />
                ))}
              </div>
            </>
          )}
          <motion.section
            key={page}
            className={home ? 'start' : 'menu'}
            initial={page === 'results' ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {home ? (
              <>
                <img className="logo" src="/assets/logo.png" alt="Wild Brawl" />
                <div className="stack">
                  <button className="primary gold" onClick={() => go('mode')}>
                    <Swords />
                    Jugar
                    <ChevronRight />
                  </button>
                  <button onClick={() => selectMode(3)}>
                    <Dumbbell />
                    Entrenamiento
                    <ChevronRight />
                  </button>
                  <button
                    onClick={() => {
                      choose(0)
                      go('stats')
                    }}
                  >
                    <PawPrint />
                    Luchadores
                    <ChevronRight />
                  </button>
                </div>
              </>
            ) : (
              <>
                <header>
                  <button
                    className="round"
                    data-back
                    aria-label="Volver"
                    onClick={() =>
                      go(
                        page === 'picks' && r.mode === arcade
                          ? 'mode'
                          : back[page] || 'home',
                      )
                    }
                  >
                    <ArrowLeft />
                  </button>
                  <h1>{titles[page]}</h1>
                </header>
                {page === 'mode' && (
                  <div className="modes">
                    {[
                      Swords,
                      Users,
                      Shield,
                      Target,
                      Flame,
                      Crown,
                      Crosshair,
                      Skull,
                      Joystick,
                    ].map((Icon, i) => (
                      <button
                        key={i}
                        className={
                          i === arcade ? 'arcadeCard' : i ? '' : 'primary'
                        }
                        onClick={() => selectMode(i)}
                      >
                        <img
                          src={
                            i === arcade
                              ? '/assets/logo.png'
                              : portrait(fighters[i].id)
                          }
                        />
                        <Icon />
                        {modes[i]}
                        <small>
                          {
                            [
                              'Contra la IA',
                              '2–4 jugadores',
                              'Dos contra dos',
                              'Práctica libre',
                              'Un nivel más por KO',
                              'Controla 20 segundos',
                              'Primer jugador con 5 KO',
                              '1 vida · 150 % de daño',
                              route.length + ' niveles',
                            ][i]
                          }
                        </small>
                      </button>
                    ))}
                  </div>
                )}
                {page === 'campaign' && <Campaign />}
                {page === 'rules' && (
                  <>
                    <h2>{modes[r.mode]}</h2>
                    {r.mode === survival && (
                      <p>
                        Cada KO sube el nivel del siguiente rival · Récord de{' '}
                        {bestKO} KO
                      </p>
                    )}
                    {objectives[r.mode] && <p>{objectives[r.mode]}</p>}
                    <div className="grid">
                      {(r.mode < 2 || r.mode >= hill) &&
                        cycle('Luchadores', count, () =>
                          update({
                            count: count === 4 ? 2 : count + 1,
                            humans:
                              r.mode === 1
                                ? count === 4
                                  ? 2
                                  : count + 1
                                : Math.min(
                                    r.humans,
                                    count === 4 ? 2 : count + 1,
                                  ),
                          }),
                        )}
                      {(r.mode === 2 || r.mode >= hill) &&
                        cycle('Jugadores humanos', r.humans, () =>
                          update({ humans: (r.humans % count) + 1 }),
                        )}
                      {r.mode !== 3 &&
                        r.mode < hill &&
                        cycle('Vidas', r.lives, () =>
                          update({ lives: (r.lives % 9) + 1 }),
                        )}
                      {r.mode < 3 &&
                        cycle(
                          'Tiempo',
                          r.minutes ? r.minutes + ' min' : 'Sin límite',
                          () =>
                            update({
                              minutes: [0, 2, 3, 5, 8, 10, 0][
                                [0, 2, 3, 5, 8, 10].indexOf(r.minutes) + 1
                              ],
                            }),
                        )}
                      {r.mode !== 3 &&
                        !solo(r.mode) &&
                        r.humans < count &&
                        cycle(
                          'Dificultad',
                          ['Fácil', 'Normal', 'Difícil'][r.level],
                          () => update({ level: (r.level + 1) % 3 }),
                        )}
                      {r.mode === 3 &&
                        cycle('Hitboxes', r.debug ? 'Sí' : 'No', () =>
                          update({ debug: !r.debug }),
                        )}
                      {cycle(
                        'Escenario',
                        r.competitive ? 'Competitivo' : 'Original',
                        () => update({ competitive: !r.competitive }),
                      )}
                      {r.mode !== sudden &&
                        (r.competitive ? (
                          <button disabled>Sin potenciadores</button>
                        ) : (
                          cycle('Potenciadores', enabled(r) ? 'Sí' : 'No', () =>
                            update({ powerups: !enabled(r) }),
                          )
                        ))}
                    </div>
                    {enabled(r) && (
                      <div className="powerList">
                        {powers.map((power, i) => (
                          <div key={i}>
                            <img src={icon(i)} />
                            <div>
                              {power.name}
                              <small>{power.detail}</small>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <button
                      className="primary gold"
                      onClick={() => {
                        choose(0)
                        go('picks')
                      }}
                    >
                      Elegir luchadores <ChevronRight />
                    </button>
                  </>
                )}
                {(page === 'picks' || page === 'stats') && (
                  <>
                    {page === 'picks' && (
                      <nav>
                        {r.picks
                          .slice(0, solo(r.mode) ? 1 : count)
                          .map((v, i) => (
                            <button
                              key={i}
                              className={slot === i ? 'gold' : ''}
                              onClick={() => choose(i)}
                            >
                              {i < r.humans ? 'J' : 'CPU '}
                              {i + 1} · {fighters[v].name}
                              {r.mode === 2
                                ? i % 2
                                  ? ' / Rojo'
                                  : ' / Azul'
                                : ''}
                            </button>
                          ))}
                      </nav>
                    )}
                    <div className="cards roster">
                      {fighters.map((f, i) => (
                        <button
                          key={f.id}
                          style={{ '--tone': f.color } as React.CSSProperties}
                          className={active === f ? 'selected primary' : ''}
                          onClick={() =>
                            page === 'stats'
                              ? inspect(i)
                              : update({
                                  picks: r.picks.map((v, j) =>
                                    j === slot ? i : v,
                                  ),
                                })
                          }
                        >
                          <img src={portrait(f.id)} />
                          {f.name}
                        </button>
                      ))}
                    </div>
                    <div className="details">
                      <Pose key={active.id} id={active.id} />
                      <div>
                        <h2>{active.name}</h2>
                        {active.special.name}
                        <small className="trait">
                          {active.special.description}
                        </small>
                      </div>
                      {page === 'stats' ? (
                        ['Partidas', 'Victorias', 'Eliminaciones'].map(
                          (l, i) => (
                            <div key={l}>
                              {l}
                              <h2>{stats[active.id]?.[i] || 0}</h2>
                            </div>
                          ),
                        )
                      ) : (
                        <div>
                          {['Velocidad', 'Potencia', 'Salto'].map((l, i) => (
                            <label key={l}>
                              {l}
                              <meter
                                value={
                                  [
                                    active.speed / 10,
                                    active.power / 1.26,
                                    active.jump / 20,
                                  ][i]
                                }
                              />
                            </label>
                          ))}
                        </div>
                      )}
                      {page === 'picks' && (
                        <button
                          className="gold"
                          onClick={() =>
                            go(r.mode === arcade ? 'campaign' : 'maps')
                          }
                        >
                          {r.mode === arcade ? 'Ver niveles' : 'Escenario'}{' '}
                          <ChevronRight />
                        </button>
                      )}
                    </div>
                  </>
                )}
                {page === 'maps' && (
                  <>
                    <div className="arenaTitle">
                      {r.randomArena ? (
                        <>
                          <h2>Escenario aleatorio</h2>
                          <span>
                            Se sortea entre {arenas.length} arenas al empezar
                            cada partida
                          </span>
                        </>
                      ) : (
                        <>
                          <h2>{arenas[r.arena].name}</h2>
                          <span>
                            {arenas[r.arena].platforms.length} plataformas ·{' '}
                            {arenas[r.arena].platforms.some((p) => p.travel) &&
                            !r.competitive
                              ? 'Con movimiento'
                              : 'Fijas'}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="cards maps">
                      <button
                        className={
                          'shuffleArena' +
                          (r.randomArena ? ' selected primary' : '')
                        }
                        aria-pressed={!!r.randomArena}
                        onClick={() => update({ randomArena: true })}
                      >
                        <Shuffle />
                        <span>Escenario aleatorio</span>
                      </button>
                      {arenas.map((a, i) => (
                        <button
                          key={a.id}
                          aria-pressed={!r.randomArena && r.arena === i}
                          className={
                            !r.randomArena && r.arena === i
                              ? 'selected primary'
                              : ''
                          }
                          onClick={() =>
                            update({ arena: i, randomArena: false })
                          }
                        >
                          <div
                            style={{
                              backgroundImage: 'url(' + background(a.id) + ')',
                            }}
                          >
                            {a.platforms.map((v, j) => (
                              <img
                                key={j}
                                src={surface(a.id)}
                                style={{
                                  width: v.w / 12.8 + '%',
                                  left: (v.x - v.w / 2) / 12.8 + '%',
                                  top: v.y / 7.2 + '%',
                                }}
                              />
                            ))}
                          </div>
                          <span>{a.name}</span>
                        </button>
                      ))}
                    </div>
                    <button className="gold" onClick={() => go('fight')}>
                      <Swords /> ¡A luchar!
                    </button>
                  </>
                )}
                {page === 'settings' && <Settings />}
                {page === 'results' && result && solo(r.mode) && (
                  <RunResult game={result} />
                )}
                {page === 'results' && result && !solo(r.mode) && (
                  <>
                    <h2>
                      <Trophy />{' '}
                      {r.mode === 2
                        ? 'Equipo ' + (result.winner % 2 ? 'rojo' : 'azul')
                        : 'J' +
                          (result.winner + 1) +
                          ' · ' +
                          result.players[result.winner].c.name +
                          ' gana'}
                    </h2>
                    <div className="podium">
                      {[...result.players]
                        .sort(
                          (a, b) =>
                            Number(
                              b.team === result.players[result.winner].team,
                            ) -
                              Number(
                                a.team === result.players[result.winner].team,
                              ) ||
                            (r.mode === hill
                              ? b.control - a.control
                              : r.mode === race
                                ? b.kos - a.kos
                                : 0) ||
                            b.lives - a.lives ||
                            b.death - a.death,
                        )
                        .map((p) => {
                          const win =
                            p.team === result.players[result.winner].team
                          return (
                            <article key={p.id} className={win ? 'win' : ''}>
                              <Pose
                                id={p.c.id}
                                clip={win ? 'victory' : 'defeat'}
                              />
                              <h2>
                                {p.id < r.humans ? 'J' : 'CPU '}
                                {p.id + 1} · {p.c.name}
                              </h2>
                              {r.mode === hill && (
                                <> {(p.control / 60).toFixed(1)} s · </>
                              )}
                              {p.kos} KO · {p.dealt}% daño
                            </article>
                          )
                        })}
                    </div>
                    <nav>
                      <button
                        className="gold primary"
                        onClick={() => go('fight')}
                      >
                        <RotateCcw />
                        Revancha
                      </button>
                      <button onClick={() => go('picks')}>
                        Cambiar luchadores
                      </button>
                    </nav>
                  </>
                )}
              </>
            )}
          </motion.section>
          {home && (
            <div className="tools">
              <button
                className="round"
                aria-label="Sonido"
                onClick={() => set({ volume: volume ? 0 : 60 })}
              >
                {volume ? <Volume2 /> : <VolumeX />}
              </button>
              <button
                className="round"
                aria-label="Pantalla completa"
                onClick={() =>
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen?.()
                }
              >
                <Maximize />
              </button>
              <button
                className="round"
                aria-label="Ajustes"
                onClick={() => go('settings')}
              >
                <Gear />
              </button>
            </div>
          )}
          <footer>
            <div>
              {pads.some(Boolean) ? <Gamepad2 /> : <Keyboard />}
              {pads.some(Boolean)
                ? 'Mando conectado'
                : device === 'touch'
                  ? 'Control táctil'
                  : 'Teclado'}
              <i />
            </div>
            {device !== 'touch' && (
              <div>
                <kbd>{padMode ? 'D-pad' : '↑ ↓'}</kbd>Mover{' '}
                <kbd>{padMode ? padName(pad[4]) : 'Enter'}</kbd>Elegir{' '}
                {!home && (
                  <>
                    <kbd>{padMode ? padName(pad[7]) : 'Esc'}</kbd>Volver
                  </>
                )}
              </div>
            )}
          </footer>
        </>
      )}
      <div className="rotate">Gira la pantalla para jugar</div>
    </main>
  )
}
export default App
