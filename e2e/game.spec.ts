import { arenas } from '../src/content/arenas'
import { fighters } from '../src/content/fighters'
import { test, expect, type Page } from '@playwright/test'
async function open(page: Page) {
  page.on('pageerror', (e) => {
    throw e
  })
  await page.goto('/')
  await expect(page.getByText('Jugar', { exact: true })).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
}
async function practice(page: Page) {
  for (const name of [
    'Entrenamiento',
    'Elegir luchadores',
    'Escenario',
    '¡A luchar!',
  ])
    await page.getByRole('button', { name }).first().click()
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('.banner')).toHaveText('', { timeout: 12000 })
}
test('offline, teclado, pausa y FPS', async ({ page, context }) => {
  await open(page)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await practice(page)
  await page.keyboard.down('d')
  await page.waitForTimeout(740)
  await page.keyboard.up('d')
  await page.keyboard.press('k', { delay: 100 })
  const fps = await page.evaluate(async () => {
    const start = performance.now()
    for (let n = 0; n < 120; n++) await new Promise(requestAnimationFrame)
    return 120000 / (performance.now() - start)
  })
  console.log('FPS Chromium headless, 1280x720', fps)
  await page.keyboard.press('Escape')
  await expect(page.getByText('Continuar')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Continuar')).toHaveCount(0)
})
test('mando estándar y Steam Input virtual, reconexión y menús', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => {
        const { buttons, connected } = document.body?.dataset || {}
        return connected
          ? [
              {
                mapping: 'standard',
                id: connected,
                axes: [0, 0],
                buttons: Array.from({ length: 17 }, (_, i) => ({
                  pressed: String(i) === buttons,
                })),
              },
            ]
          : []
      },
    })
  })
  await open(page)
  const connect = (s: string) =>
    page.evaluate((s) => (document.body.dataset.connected = s), s)
  async function press(b: number) {
    await page.evaluate((b) => (document.body.dataset.buttons = String(b)), b)
    await page.waitForTimeout(140)
    await page.evaluate(() => delete document.body.dataset.buttons)
    await page.waitForTimeout(150)
  }
  await connect('Standard Gamepad')
  await press(0)
  await expect(page.getByText('Modo de juego')).toBeVisible()
  await press(0)
  await press(0)
  await expect(page.getByText('Elige a tu luchador')).toBeVisible()
  await press(13)
  await press(0)
  await expect(page.getByText('Elige escenario')).toBeVisible()
  await press(14)
  await press(0)
  await expect(
    page.getByRole('button', { name: 'Escenario aleatorio' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await press(13)
  await press(13)
  await press(0)
  await expect(page.locator('canvas')).toBeVisible()
  await connect('')
  await page.waitForTimeout(200)
  await connect('Steam Virtual Gamepad')
  await press(9)
  await expect(page.getByText('Continuar')).toBeVisible()
  await press(1)
  await expect(page.getByText('Continuar')).toHaveCount(0)
})
test('multitáctil en horizontal', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  })
  await open(page)
  await practice(page)
  const points = await Promise.all(
    ['.stick', '[data-bit="16"]', '[data-bit="32"]'].map(async (sel, i) => {
      const b = (await page.locator(sel).boundingBox())!
      return {
        id: i,
        x: b.x + b.width * (i ? 0.5 : 0.84),
        y: b.y + b.height / 2,
      }
    }),
  )
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: points,
  })
  await expect(page.locator('.pressed')).toHaveCount(3)
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
  await expect(page.locator('.pressed')).toHaveCount(0)
  await page.close()
})
test('combate local, eliminación, estadísticas y revancha', async ({
  page,
}) => {
  await open(page)
  await page.getByRole('button', { name: 'Sonido' }).click()
  await page.evaluate(() => {
    const key = 'wild-prefs-v1'
    const data = JSON.parse(localStorage.getItem(key)!)
    data.state.rules.lives = 1
    localStorage.setItem(key, JSON.stringify(data))
  })
  await page.reload()
  for (const name of [
    'Jugar',
    'Multijugador local',
    'Elegir luchadores',
    'Escenario',
    '¡A luchar!',
  ])
    await page.getByRole('button', { name }).first().click()
  await page.keyboard.down('d')
  await expect(page.getByText('Resultados')).toBeVisible({ timeout: 15000 })
  await page.keyboard.up('d')
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('wild-prefs-v1')!).state.stats.bruno[1],
    ),
  ).toBe(1)
  await page.getByText('Revancha').click()
  await expect(page.locator('canvas')).toBeVisible()
})
test('todas las arenas cargan en Pixi con cuatro luchadores', async ({
  page,
}) => {
  test.setTimeout(90000)
  await open(page)
  await page.getByRole('button', { name: 'Sonido' }).click()
  for (let arena = 0; arena < arenas.length; arena++) {
    await page.evaluate(
      ({ arena, rosterSize }) => {
        const key = 'wild-prefs-v1'
        const data = JSON.parse(localStorage.getItem(key)!)
        Object.assign(data.state.rules, {
          arena,
          picks: [0, 1, 2, 3].map((n) => (arena + n) % rosterSize),
        })
        localStorage.setItem(key, JSON.stringify(data))
      },
      { arena, rosterSize: fighters.length },
    )
    await page.reload()
    for (const name of [
      'Jugar',
      'Equipos 2v2',
      'Elegir luchadores',
      'Escenario',
      '¡A luchar!',
    ])
      await page.getByRole('button', { name }).first().click()
    await expect(page.locator('.hud article img[src]')).toHaveCount(4)
    await expect(page.locator('canvas')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByText('Salir al menú').click()
  }
})
async function keyboardChoose(page: Page, name: string) {
  const target = page.getByRole('button', { name }).first()
  await expect(target).toBeVisible()
  for (let n = 0; n < 24; n++) {
    if (await target.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press('Tab')
  }
  await expect(target).toBeFocused()
  await page.keyboard.press('Enter')
}
test('PC sin ratón, dos jugadores, muerte súbita y revancha', async ({
  page,
}) => {
  await open(page)
  await keyboardChoose(page, 'Jugar')
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/modos.jpg' })
  await keyboardChoose(page, 'Muerte súbita')
  await keyboardChoose(page, 'Jugadores humanos')
  await expect(
    page.getByRole('button', { name: /Jugadores humanos 2/ }),
  ).toBeVisible()
  for (const label of ['Elegir luchadores', 'Escenario', '¡A luchar!'])
    await keyboardChoose(page, label)
  await expect(page.locator('.hud b')).toHaveText(['150%', '150%'])
  await expect(page.locator('.banner')).toHaveText('', { timeout: 10000 })
  await page.keyboard.press('Escape')
  await expect(page.getByText('Teclado 2')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.down('ArrowRight')
  await expect(page.getByText('Resultados')).toBeVisible({ timeout: 8000 })
  await page.keyboard.up('ArrowRight')
  await expect(page.locator('.win')).toContainText('J1')
  await keyboardChoose(page, 'Revancha')
  await expect(page.locator('.hud b')).toHaveText(['150%', '150%'])
})
test('PC, ataques de ambos teclados sin bloque numérico', async ({ page }) => {
  const now = new Date('2026-01-01T10:00:00Z')
  await page.clock.install({ time: now })
  await open(page)
  for (const label of [
    'Jugar',
    'Multijugador local',
    'Potenciadores',
    'Elegir luchadores',
    'Escenario',
    '¡A luchar!',
  ])
    await keyboardChoose(page, label)
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('.banner')).toHaveText('', { timeout: 10000 })
  await page.clock.pauseAt(new Date(now.getTime() + 30000))
  await page.keyboard.down('d')
  await page.keyboard.down('ArrowLeft')
  await page.clock.runFor(450)
  await page.keyboard.up('d')
  await page.keyboard.up('ArrowLeft')
  await page.keyboard.press('j')
  await page.keyboard.press('Digit1')
  await page.clock.runFor(250)
  await expect(
    page.locator('.hud article').first().locator('b'),
  ).not.toHaveText('0%')
  await expect(page.locator('.hud article').last().locator('b')).not.toHaveText(
    '0%',
  )
})
test('PC, recogida automática de objeto y marcador de colina', async ({
  page,
}) => {
  const start = new Date('2026-01-01T10:00:00Z')
  await page.clock.install({ time: start })
  await open(page)
  for (const label of ['Jugar', 'Rey de la colina', 'Jugadores humanos'])
    await keyboardChoose(page, label)
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/reglas.jpg' })
  for (const label of ['Elegir luchadores', 'Escenario', '¡A luchar!'])
    await keyboardChoose(page, label)
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('.banner')).toHaveText('', { timeout: 10000 })
  await page.waitForTimeout(4200)
  await page.screenshot({ path: 'test-results/power.jpg' })
  await page.clock.pauseAt(new Date(start.getTime() + 30000))
  await page.keyboard.down('d')
  await page.clock.runFor(450)
  await page.keyboard.up('d')
  await page.clock.runFor(200)
  await expect(page.locator('.notice')).toContainText(/Cura|Escudo|Furia|Turbo/)
  await expect(page.locator('.timer')).toHaveText('CONTROL · J1')
})
for (const [name, map] of [
  ['Marea', 'Atlántida'],
  ['Nube', 'Santuario Sakura'],
  ['Roca', 'Gruta de amatista'],
]) {
  test('selección y especial de ' + name + ' en ' + map, async ({ page }) => {
    const start = new Date('2026-01-01T10:00:00Z')
    await page.clock.install({ time: start })
    await open(page)
    for (const label of [
      'Entrenamiento',
      'Elegir luchadores',
      name,
      'Escenario',
      map,
      '¡A luchar!',
    ]) {
      await page.getByRole('button', { name: label, exact: true }).click()
    }
    await expect(page.locator('.hud article').first()).toHaveAttribute(
      'data-id',
      name.toLowerCase(),
    )
    await expect(page.locator('.banner')).toHaveText('', { timeout: 10000 })
    await page.clock.pauseAt(new Date(start.getTime() + 30000))
    await page.keyboard.press('l')
    await page.clock.runFor(270)
    await page.screenshot({ path: 'test-results/' + name + '.jpg' })
    await page.clock.runFor(1200)
    await expect(page.locator('.timer')).toHaveText(/0:0[1-9]/)
  })
}
for (const mode of ['Arcade', 'Supervivencia']) {
  test(mode + ' sube de nivel tras conseguir un KO', async ({ page }) => {
    const start = new Date('2026-01-01T10:00:00Z')
    await page.clock.install({ time: start })
    await open(page)
    await keyboardChoose(page, 'Jugar')
    await keyboardChoose(page, 'Supervivencia')
    await keyboardChoose(page, 'Potenciadores')
    if (mode === 'Arcade') {
      await page.keyboard.press('Escape')
      await keyboardChoose(page, 'Arcade')
    } else await keyboardChoose(page, 'Elegir luchadores')
    await keyboardChoose(page, 'Roca')
    if (mode === 'Arcade') {
      await keyboardChoose(page, 'Ver niveles')
      await expect(page.locator('.levels button:disabled')).toHaveCount(7)
      await page.waitForTimeout(420)
      await page.screenshot({ path: 'test-results/ruta.jpg' })
      await keyboardChoose(page, 'Nivel 1')
    } else {
      await keyboardChoose(page, 'Escenario')
      await keyboardChoose(page, '¡A luchar!')
    }
    await expect(page.locator('.banner')).toHaveText('2')
    await page.clock.pauseAt(new Date(start.getTime() + 30000))
    for (
      let i = 0;
      i < 130 && (await page.locator('.banner').textContent()) !== '¡LUCHA!';
      i++
    )
      await page.clock.runFor(16)
    await expect(page.locator('.banner')).toHaveText('¡LUCHA!')
    for (let i = 0; i < 22; i++) {
      await page.keyboard.press('l')
      await page.clock.runFor(i % 3 === 2 ? 180 : 160)
    }
    await page.clock.runFor(1100)
    if (mode === 'Arcade') {
      await expect(page.getByText('¡Nivel 1 superado!')).toBeVisible()
      await page.clock.resume()
      await expect(page.locator('.menu')).toHaveCSS('opacity', '1')
      await page.screenshot({ path: 'test-results/avance.jpg' })
      await keyboardChoose(page, 'Siguiente nivel')
      await expect(page.locator('canvas')).toBeVisible()
      await expect(page.locator('.timer')).toContainText('NIVEL 2')
      await expect(page.locator('.hud')).toContainText('Pincho')
      await page.reload()
      for (const name of ['Jugar', 'Arcade', 'Ver niveles'])
        await keyboardChoose(page, name)
      await expect(page.locator('.levels button:enabled')).toHaveCount(2)
      await expect(page.getByRole('button', { name: /Nivel 2/ })).toBeFocused()
    } else {
      await expect(page.locator('.timer')).toContainText('NIVEL 2 · 1 KO')
      await expect(page.locator('.hud')).toContainText('Bruno')
      await page.clock.runFor(350)
      await page.screenshot({ path: 'test-results/supervivencia.jpg' })
    }
  })
}
test('escenario aleatorio con ratón y teclado, y selección manual', async ({
  page,
}) => {
  await open(page)
  for (const name of ['Entrenamiento', 'Elegir luchadores', 'Escenario'])
    await keyboardChoose(page, name)
  const shuffle = page.getByRole('button', { name: 'Escenario aleatorio' })
  await shuffle.click()
  await expect(shuffle).toHaveAttribute('aria-pressed', 'true')
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/aleatorio.jpg' })
  await page.getByRole('button', { name: 'Regata aérea' }).click()
  await expect(shuffle).toHaveAttribute('aria-pressed', 'false')
  await keyboardChoose(page, 'Escenario aleatorio')
  await keyboardChoose(page, '¡A luchar!')
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('.notice')).toHaveText(
    new RegExp('^(' + arenas.map((a) => a.name).join('|') + ')$'),
  )
})
