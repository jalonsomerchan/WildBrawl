import { chromium } from '@playwright/test'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } })
p.on('pageerror', console.error)
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text())
})
await p.goto(process.argv[2] || 'http://127.0.0.1:5173/')
const snap = async (name) => {
  await p.waitForTimeout(600)
  await p.screenshot({ path: 'test-results/' + name + '.jpg' })
}
await snap('home')
for (const s of [
  'Jugar',
  'Combate rápido',
  'Elegir luchadores',
  'Escenario',
  '¡A luchar!',
]) {
  await p.getByRole('button', { name: s }).first().click({ timeout: 3000 })
  await snap(s.split(' ')[0])
}
await p.waitForTimeout(2900)
await snap('game')
await b.close()
