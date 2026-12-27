import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(process.argv[2] || 'http://127.0.0.1:5173/')
  for (const name of ['Jugar', 'Combate rápido', 'Elegir luchadores'])
    await page.getByRole('button', { name }).click()
  for (const view of ['roster', 'maps']) {
    if (view === 'maps') {
      await page.getByRole('button', { name: 'Escenario' }).click()
      await page.getByRole('button', { name: 'Santuario Sakura' }).click()
    }
    for (const [width, height] of [
      [1280, 720],
      [844, 390],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(430)
      await page.screenshot({ path: 'test-results/' + view + width + '.jpg' })
      const clipped = await page
        .locator('.cards button')
        .evaluateAll((nodes) =>
          nodes
            .filter(
              (n) =>
                n.scrollWidth > n.clientWidth + 1 ||
                n.scrollHeight > n.clientHeight + 1,
            )
            .map((n) => n.textContent),
        )
      console.log(width, view, clipped)
    }
  }
} finally {
  await browser.close()
}
