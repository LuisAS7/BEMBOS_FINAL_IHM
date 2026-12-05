import { expect, test } from '@playwright/test'

const line = { k: 'demo|regular', id: 'demo', n: 'Combo de prueba', u: 34.16, q: 1, o: 'Regular' }
const dialog = page => page.getByRole('dialog')

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => route.request().url().startsWith(baseURL)
    ? route.continue() : route.abort())
  await page.addInitScript(() => {
    window.SpeechRecognition = undefined
    window.webkitSpeechRecognition = undefined
  })
})

async function reachPayment(page) {
  await page.addInitScript(item => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem('bb_cart', JSON.stringify([item]))
    localStorage.setItem('bb_ad', JSON.stringify({ type: 'retiro', localCode: '2138', local: 'La Fontana', text: 'La Fontana' }))
  }, line)
  await page.goto('/')
  await page.getByRole('button', { name: /^Carrito,/ }).click()
  await dialog(page).getByRole('button', { name: /Completar compra/ }).click()
  await page.getByLabel('Correo electrónico').fill('pedido@example.test')
  await page.getByRole('button', { name: /Continuar a Envío/ }).click()
  await page.getByRole('button', { name: /Continuar a confirmar/ }).click()
  await expect(page.getByRole('button', { name: /Confirmar y pagar S\/ 34\.16/ })).toBeVisible()
}

test('RF-15 el pago en efectivo acepta importes con céntimos y calcula el vuelto', async ({ page }) => {
  await reachPayment(page)
  await page.getByRole('radio', { name: /Contra entrega/ }).check()
  const amount = page.getByLabel('¿Con cuánto pagarás?')
  const feedback = page.locator('#cash-amount-feedback')
  for (const [value, expected] of [['34.15', /igual o mayor a S\/ 34\.16/], ['abc', /monto válido/], ['-40', /monto válido/],
    ['34.16', /Vuelto estimado: S\/ 0\.00/], ['34.20', /Vuelto estimado: S\/ 0\.04/], ['35', /Vuelto estimado: S\/ 0\.84/],
    ['40', /Vuelto estimado: S\/ 5\.84/], ['34,20', /Vuelto estimado: S\/ 0\.04/]]) {
    await amount.fill(value)
    await amount.blur()
    await expect(feedback, value).toHaveText(expected)
  }
  await page.getByRole('button', { name: 'S/ 50.00' }).click()
  await expect(feedback).toHaveText(/Vuelto estimado: S\/ 15\.84/)
  await amount.fill('34.20')
  expect(await amount.evaluate(node => node.checkValidity())).toBe(true)
  await page.getByRole('button', { name: /Confirmar y pagar/ }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bb_orders') ?? '[]').length)).toBe(1)
})

test('RF-16 cambiar de método limpia errores y datos de tarjeta', async ({ page }) => {
  await reachPayment(page)
  await page.getByLabel('Número de tarjeta').fill('4111 1111')
  await page.getByRole('button', { name: /Confirmar y pagar/ }).click()
  await expect(page.getByRole('alert').filter({ hasText: /tarjeta/ })).toBeVisible()
  await page.getByRole('radio', { name: /Contra entrega/ }).check()
  await expect(page.getByRole('alert').filter({ hasText: /tarjeta/ })).toHaveCount(0)
  await expect(page.getByLabel('Número de tarjeta')).toHaveCount(0)
  await page.getByRole('button', { name: /Confirmar y pagar/ }).click()
  await expect(page.getByRole('alert')).toContainText(/monto con el que pagarás/)
  await page.getByRole('radio', { name: /Tarjeta/ }).check()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByLabel('Número de tarjeta')).toHaveValue('')
  await expect(page.getByLabel('Correo electrónico')).toHaveCount(0)
  await expect(page.getByText('pedido@example.test')).toBeVisible()
})

const setTextSize = (page, fs) => page.addInitScript(size => {
  localStorage.setItem('bb_a11y', JSON.stringify({ m: 'std', fs: size, sp: false, hl: false, simple: false, fv: true, hoverRead: false, speechRate: 1 }))
}, fs)

test('RF-18 el carrusel rota cada 15 s, se pausa y respeta el movimiento reducido', async ({ page }) => {
  await page.clock.install()
  await page.goto('/')
  const current = () => page.locator('.promo-carousel__dot[aria-current=true]').getAttribute('aria-label')
  await expect.poll(current).toMatch(/^Promoción 1/)
  await page.mouse.move(5, 5)
  await page.clock.runFor(15100)
  await expect.poll(current).toMatch(/^Promoción 2/)
  await page.getByRole('button', { name: 'Pausar rotación' }).click()
  await page.mouse.move(5, 5)
  await page.getByRole('button', { name: 'Reanudar rotación' }).blur()
  await page.clock.runFor(31000)
  await expect.poll(current).toMatch(/^Promoción 2/)
  await expect(page.getByRole('button', { name: /^Promoción (anterior|siguiente)$/ })).toHaveCount(0)
  await page.getByRole('button', { name: /^Promoción 2 de 3/ }).focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(current).toMatch(/^Promoción 3/)
  await expect(page.getByRole('button', { name: /^Promoción 3 de 3/ })).toBeFocused()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(page.getByRole('button', { name: 'Reanudar rotación' })).toBeVisible()
})

test('RF-04 y RF-08 la cabecera usa un menú compacto sin desplazamiento horizontal al 200 %', async ({ page }) => {
  await setTextSize(page, 200)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const toggle = page.getByRole('button', { name: 'Menú', exact: true }).first()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('#header-compact-panel button', { hasText: 'Promos Exclusivas' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('button', { name: /^Carrito,/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Iniciar Sesión/ })).toBeVisible()
  await toggle.click()
  await page.locator('#header-compact-panel button', { hasText: 'Locales' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Locales/i)
  await page.goto('/')
  const columns = await page.locator('.grid-p').first().evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)
  expect(columns).toBeLessThanOrEqual(2)
})

test('RF-01 el catálogo de escritorio usa cuatro columnas y precios completos en una línea', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const grid = page.locator('.grid-p').first()
  expect(await grid.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(4)
  const heights = await page.locator('.product-card__amount').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height))
  expect(Math.max(...heights)).toBeLessThan(40)
  await expect(page.getByRole('button', { name: /Alquila tu local/ })).toHaveCount(0)
})

test('RF-17 el seguimiento diferencia retiro y agrupa la simulación', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('bb_orders', JSON.stringify([
    { code: 'BEM-TEST1', total: 18.9, s: 2, delivery: { type: 'retiro', text: 'La Fontana' }, items: [] },
  ])))
  await page.goto('/')
  await page.getByRole('button', { name: 'Sigue tu pedido' }).click()
  const steps = dialog(page).getByRole('list', { name: 'Etapas del pedido' }).getByRole('listitem')
  await expect(steps).toHaveText([/Confirmado/, /En preparación/, /Listo para recoger/, /Recogido/])
  await expect(steps.nth(2)).toHaveAttribute('aria-current', 'step')
  await expect(dialog(page).getByText('BEM-TEST1')).toBeVisible()
  await expect(dialog(page).getByRole('region', { name: /Simulación académica/ })).toBeVisible()
})
