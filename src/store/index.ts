import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaults } from '../engine/simulation'
export const devices = [
  'Auto',
  'Teclado 1',
  'Teclado 2',
  'Mando 1',
  'Mando 2',
  'Mando 3',
  'Mando 4',
  'Táctil',
]
export const keys = [
  'KeyA KeyD KeyW KeyS Space KeyJ KeyK KeyL KeyI KeyU Escape'.split(' '),
  'ArrowLeft ArrowRight ArrowUp ArrowDown Enter Numpad1 Numpad2 Numpad3 Numpad5 Numpad4 Escape'.split(
    ' ',
  ),
]
export const initial = {
  rules: { ...defaults, powerups: true },
  volume: 60,
  shake: true,
  fx: true,
  hq: true,
  dead: 20,
  sense: 100,
  pad: [14, 15, 12, 13, 0, 2, 3, 1, 5, 4, 9],
  keys,
  assign: [0, 0, 0, 0],
  order: [0, 1, 2, 3, 4, 5],
  size: 100,
  opacity: 80,
  inset: 4,
  height: 6,
  cleared: {} as Record<string, number>,
  bestKO: 0,
  stats: {} as Record<string, number[]>,
}
export const usePrefs = create(
  persist(() => initial, { name: 'wild-prefs-v1' }),
)
export const prefs = usePrefs.getState
export const set = usePrefs.setState
export const useUI = create(() => ({
  page: 'home',
  device: 'keyboard',
  pad: '',
  capture: -1,
  paused: false,
  pads: [] as string[],
}))
export const ui = useUI.setState
export const go = (page: string) => ui({ page, paused: false, capture: -1 })
