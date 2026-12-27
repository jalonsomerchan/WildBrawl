import { Check, Crown, Lock, Play, RotateCcw, ChevronRight } from 'lucide-react'
import { fighters, portrait } from '../content/fighters'
import { arenas, background } from '../content/arenas'
import { route, arcade } from '../content/campaign'
import type { Game } from '../engine/simulation'
import { go, prefs, set, usePrefs } from '../store'

function start(stage: number) {
  set({ rules: { ...prefs().rules, stage } })
  go('fight')
}

export function Campaign() {
  const { rules, cleared } = usePrefs()
  const hero = fighters[rules.picks[0]]
  const progress = cleared[hero.id] ?? 0
  const current = Math.min(progress, route.length - 1)
  return (
    <>
      <div className="journey">
        <img src={portrait(hero.id)} />
        <h2>{hero.name}</h2>
        <span>
          {progress} de {route.length} superados
        </span>
        <div>
          {route.map((_, i) => (
            <i key={i} className={i < progress ? 'won' : ''} />
          ))}
        </div>
      </div>
      <div className="levels">
        {route.map(({ arena, opponent, lives }, i) => {
          const rival = fighters[opponent],
            map = arenas[arena]
          const Icon =
            i < progress
              ? Check
              : i > progress
                ? Lock
                : i === route.length - 1
                  ? Crown
                  : Play
          return (
            <button
              key={map.id}
              disabled={i > progress}
              className={i === current ? 'primary selected' : ''}
              onClick={() => start(i)}
              style={{
                backgroundImage:
                  'linear-gradient(0deg,#051235 4%,#06183fdb 32%,#0b255100 75%),url(' +
                  background(map.id) +
                  ')',
              }}
            >
              <span>
                Nivel {i + 1} <Icon />
              </span>
              <img src={portrait(rival.id)} />
              <b>{rival.name}</b>
              <small>
                {map.name} · {lives} ♥
              </small>
            </button>
          )
        })}
      </div>
      <p>Tres vidas por nivel · Elige un duelo desbloqueado para jugar</p>
    </>
  )
}

export function RunResult({ game }: { game: Game }) {
  const { bestKO } = usePrefs()
  const [hero, rival] = game.players
  const story = game.rules.mode === arcade,
    win = game.winner === 0
  const stage = game.rules.stage
  const finished = story && win && stage === route.length - 1
  const next = story && win && !finished ? route[stage + 1] : null
  return (
    <>
      <h2>
        {story
          ? finished
            ? '¡Campeón de Arcade!'
            : win
              ? '¡Nivel ' + (stage + 1) + ' superado!'
              : 'Nivel ' + (stage + 1) + ' · Derrota'
          : 'Supervivencia · Nivel ' + game.enemyLevel}
      </h2>
      <div className="runResult">
        <img src={portrait(hero.c.id)} />
        <div>
          <h2>{hero.c.name}</h2>
          <p>
            {hero.kos} KO · {hero.dealt}% de daño causado
          </p>
          <strong>
            {story
              ? next
                ? 'Siguiente rival · ' + fighters[next.opponent].name
                : finished
                  ? 'Has completado los ' + route.length + ' duelos'
                  : 'Rival · ' + rival.c.name
              : 'Récord de supervivencia · ' + bestKO + ' KO'}
          </strong>
        </div>
        {finished ? (
          <Crown />
        ) : (
          <img src={portrait(next ? fighters[next.opponent].id : rival.c.id)} />
        )}
      </div>
      <nav>
        <button
          className="gold primary"
          onClick={() =>
            story ? start(next ? stage + 1 : finished ? 0 : stage) : go('fight')
          }
        >
          {next ? <ChevronRight /> : <RotateCcw />}
          {next
            ? 'Siguiente nivel'
            : finished
              ? 'Volver a empezar'
              : story
                ? 'Reintentar nivel'
                : 'Otra partida'}
        </button>
        {story && <button onClick={() => go('campaign')}>Ver niveles</button>}
        <button onClick={() => go('picks')}>Cambiar luchador</button>
      </nav>
    </>
  )
}
