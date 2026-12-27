import { arenas } from './arenas'
import { fighters } from './fighters'

export const arcade = 8
export const survival = 4
export const solo = (mode: number) => mode === arcade || mode === survival

function stage(enemy: string, map: string, lives: number) {
  const opponent = fighters.findIndex((f) => f.id === enemy)
  const arena = arenas.findIndex((a) => a.id === map)
  if (opponent < 0 || arena < 0) throw new Error('Nivel de Arcade desconocido')
  return { opponent, arena, lives }
}
export const route = [
  stage('chispa', 'bosque', 1),
  stage('pincho', 'jardin', 1),
  stage('nube', 'sakura', 1),
  stage('marea', 'atlantida', 2),
  stage('pluma', 'regata', 2),
  stage('rayo', 'ciudad', 2),
  stage('bruno', 'volcan', 2),
  stage('roca', 'castillo', 3),
]
export function nextOpponent(hero: number, kos: number) {
  return (hero + 1 + (kos % (fighters.length - 1))) % fighters.length
}
