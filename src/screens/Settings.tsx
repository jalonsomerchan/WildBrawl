import { useState } from 'react'
import { devices, initial, set, usePrefs, useUI, ui } from '../store'
import { padName, keyLabel } from '../engine/input'
const labels = [
  'Izquierda',
  'Derecha',
  'Arriba',
  'Abajo',
  'Salto',
  'Ligero',
  'Fuerte',
  'Especial',
  'Esquiva',
  'Recuperar',
  'Pausa',
]
export function Settings() {
  const p = usePrefs(),
    { capture, pads } = useUI()
  const [tab, select] = useState(0)
  const opts = (
    list: [keyof typeof initial, string, number?, number?, number?][],
  ) =>
    list.map(([key, label, min = 0, max = 100, step = 10]) => {
      const v = p[key] as boolean | number
      return (
        <button
          key={key}
          onClick={() =>
            set({
              [key]:
                typeof v === 'boolean' ? !v : v + step > max ? min : v + step,
            })
          }
        >
          {label}{' '}
          <em>{typeof v === 'boolean' ? (v ? 'Sí' : 'No') : v + '%'}</em>
        </button>
      )
    })
  return (
    <>
      <p><small>Analítica de uso: AlonApi contabiliza aperturas y acciones de juego, navegador y tipo de dispositivo de forma agregada. No utiliza cookies de analítica ni guarda IP, User-Agent completo ni identificadores personales. Respeta las preferencias DNT y GPC.</small></p>
      <nav>
        {[
          'General',
          'Mando',
          'Teclado 1',
          'Teclado 2',
          'Táctil',
          'Dispositivos',
        ].map((l, i) => (
          <button
            key={l}
            className={tab === i ? 'gold' : ''}
            onClick={() => {
              select(i)
              ui({ capture: -1 })
            }}
          >
            {l}
          </button>
        ))}
      </nav>
      <div className="grid settings">
        {!tab &&
          opts([
            ['volume', 'Volumen'],
            ['hq', 'Alta resolución'],
            ['shake', 'Sacudida'],
            ['fx', 'Estelas y partículas'],
          ])}
        {tab >= 1 &&
          tab <= 3 &&
          labels.map((l, i) => {
            const n = (tab - 1) * 11 + i
            return (
              <button key={l} onClick={() => ui({ capture: n })}>
                {l}
                <em>
                  {capture === n
                    ? 'Pulsa…'
                    : tab === 1
                      ? padName(p.pad[i])
                      : keyLabel(p.keys[tab - 2][i])}
                </em>
              </button>
            )
          })}
        {tab === 1 &&
          opts([
            ['dead', 'Zona muerta', 10, 60, 5],
            ['sense', 'Sensibilidad', 50, 150],
          ])}
        {tab === 4 &&
          opts([
            ['opacity', 'Opacidad', 30],
            ['size', 'Tamaño', 70, 130],
            ['inset', 'Margen lateral', 1, 21, 2],
            ['height', 'Margen inferior', 2, 26, 4],
          ])}
        {tab === 4 &&
          ['Recuperar', 'Esquiva', 'Especial', 'Fuerte', 'Ligero', 'Salto'].map(
            (l, i) => (
              <button
                key={l}
                onClick={() => {
                  const order = p.order.slice(),
                    other = order.indexOf((order[i] + 1) % 6)
                  ;[order[i], order[other]] = [order[other], order[i]]
                  set({ order })
                }}
              >
                {l} <em>Pos. {p.order[i] + 1}</em>
              </button>
            ),
          )}
        {tab === 5 &&
          p.assign.map((a, i) => (
            <button
              key={i}
              onClick={() =>
                set({
                  assign: p.assign.map((v, j) =>
                    j === i ? (v + 1) % devices.length : v,
                  ),
                })
              }
            >
              Jugador {i + 1} <em>{devices[a]}</em>
            </button>
          ))}
        <button
          onClick={() => {
            const { rules, stats, cleared, bestKO } = p
            set({ ...initial, rules, stats, cleared, bestKO })
            ui({ capture: -1 })
          }}
        >
          Restablecer ajustes
        </button>
      </div>
      <p>
        {tab === 5
          ? pads.filter(Boolean).join(' • ') ||
            'Pulsa un botón del mando para conectarlo'
          : tab === 4
            ? 'Posiciones de izquierda a derecha · Arriba 1–3 · Abajo 4–6'
            : tab
              ? 'Selecciona una acción y pulsa la nueva tecla o botón. Esc cancela.'
              : 'Los cambios se guardan en este dispositivo.'}
      </p>
    </>
  )
}
