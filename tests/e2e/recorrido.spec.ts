import { expect, test, type Page } from '@playwright/test'

const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/?calidad=baja&fijo')
  await page.waitForSelector('#modo:enabled', { timeout: 40_000 })
})
test.afterEach(() => expect(errors).toEqual([]))

const position = (page: Page) => page.evaluate(() => ({ ...window.__CAMPUS__.walker.position }))

test('se recorre solo con teclado y responde dónde estoy', async ({ page }) => {
  await page.keyboard.press('m')
  await expect(page.locator('#aviso')).toContainText('Portería peatonal')
  const before = await position(page)
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(1500)
  await page.keyboard.up('ArrowUp')
  const after = await position(page)
  expect(before.x - after.x).toBeGreaterThan(1.5)
  await page.keyboard.press('e')
  await expect(page.locator('#aviso')).toContainText('mirando al occidente')
})

test('ir a un lugar lleva allí, de frente y con su descripción', async ({ page }) => {
  await page.getByLabel('Ir a').selectOption({ label: 'Biblioteca' })
  await expect(page.locator('#aviso')).toContainText('fachada norte del Bloque B')
  await expect(page.locator('#escena')).toBeFocused()
  await page.getByRole('button', { name: '¿Dónde estoy?' }).click()
  await expect(page.locator('#aviso')).toContainText(/Biblioteca, a \d+ metros, al frente/)
})

test('ningún aviso tapa la descripción del lugar elegido', async ({ page }) => {
  const names = (await page.locator('#ir option:not([value=""])').allTextContents())
  expect(names).toHaveLength(15)
  for (const name of names) {
    await page.getByLabel('Ir a').selectOption({ label: name })
    await page.waitForTimeout(250)
    const text = (await page.locator('#aviso').textContent())!
    expect(text.startsWith(`${name}. `) && text.length > name.length + 15, `${name} → ${text}`).toBe(true)
  }
})

test('en celular el panel cabe y se puede avanzar con el dedo', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await page.goto('/?calidad=baja&fijo')
  await page.waitForSelector('#modo:enabled', { timeout: 40_000 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.locator('#modo').tap()
  const before = await position(page)
  await page.locator('#avanzar').dispatchEvent('pointerdown', { pointerId: 1 }).catch(() => {})
  await page.waitForTimeout(900)
  expect(Math.abs((await position(page)).x - before.x)).toBeGreaterThan(0.8)
  await page.close()
})
