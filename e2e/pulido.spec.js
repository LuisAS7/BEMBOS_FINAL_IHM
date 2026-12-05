import { expect, test } from '@playwright/test'

const line = { k: 'b3|x', id: 'b3', n: 'Combo A lo pobre Black', u: 20.9, q: 2, o: 'A lo pobre Mediana, Papa Grande, Inca Kola Zero personal', selection: { burger: 'medium', fries: 'large', drink: 'zero', sauces: [], extras: [] }, mode: 'retiro' }
const dialog = page => page.getByRole('dialog')
const tileRequests = []

test.beforeEach(async ({ page, baseURL }) => {
  tileRequests.length = 0
  await page.route('**/*', route => {
    const url = route.request().url()
    if (url.startsWith(baseURL)) return route.continue()
    if (url.includes('tile.openstreetmap.org')) tileRequests.push(url)
    return route.abort()
  })
  await page.addInitScript(item => {
    window.SpeechRecognition = undefined
    window.webkitSpeechRecognition = undefined
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem('bb_cart', JSON.stringify([item]))
    localStorage.setItem('bb_ad', JSON.stringify({ type: 'retiro', localCode: '2138', local: 'La Fontana', text: 'La Fontana' }))
  }, line)
})

async function openCart(page) {
  await page.goto('/')
  await page.getByRole('button', { name: /^Carrito,/ }).first().click()
  await expect(dialog(page)).toHaveAccessibleName('Tu carrito')
}

test('PF-07 Editar abre la edición rápida y la edición completa sigue disponible para T5', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openCart(page)
  await expect(dialog(page).getByRole('button', { name: /Edición rápida|Edición completa/ })).toHaveCount(0)
  await dialog(page).getByRole('button', { name: 'Editar Combo A lo pobre Black' }).click()
  await expect(dialog(page)).toHaveAccessibleName('Edición rápida')
  await dialog(page).getByRole('button', { name: 'Abrir edición completa por pasos' }).click()
  await expect(page.locator('#product-page-title')).toHaveText('Combo A lo pobre Black')
  await expect(page.getByRole('button', { name: 'Cancelar edición' })).toBeVisible()
})

test('PF-02 y PF-03 la cantidad no muestra flechas nativas y el resumen distingue el total anterior y el nuevo', async ({ page }) => {
  await openCart(page)
  await dialog(page).getByRole('button', { name: 'Editar Combo A lo pobre Black' }).click()
  const quantity = dialog(page).getByRole('spinbutton', { name: 'Cantidad' })
  expect(await quantity.evaluate(node => getComputedStyle(node).appearance)).toBe('textfield')
  const prices = dialog(page).getByRole('status', { name: 'Resumen de precios' })
  await expect(prices).toContainText('Precio por unidadS/ 20.90')
  await expect(prices).toContainText('Total anteriorS/ 41.80')
  await quantity.fill('3')
  await expect(prices).toContainText('Nuevo totalS/ 62.70')
  await expect(prices).toContainText('Diferencia+S/ 20.90')
  await dialog(page).getByRole('button', { name: 'Restar cantidad' }).click()
  await expect(quantity).toHaveValue('2')
  await expect(prices.getByText('Diferencia')).toHaveCount(0)
})

for (const [width, centered] of [[1440, true], [390, false]]) {
  test(`PF-04 la edición rápida es ${centered ? 'un diálogo centrado' : 'una hoja inferior'} a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await openCart(page)
    await dialog(page).getByRole('button', { name: 'Editar Combo A lo pobre Black' }).click()
    await expect(dialog(page)).toHaveAccessibleName('Edición rápida')
    const box = await dialog(page).boundingBox()
    const bottomGap = 844 - (box.y + box.height)
    if (centered) {
      expect(bottomGap).toBeGreaterThan(8)
      expect(Math.abs(bottomGap - box.y)).toBeLessThan(4)
    } else expect(Math.abs(bottomGap)).toBeLessThan(2)
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveAccessibleName('Tu carrito')
  })
}

test('PF-06 y PF-09 la línea del carrito agrupa acciones y el botón final dice Completar compra', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openCart(page)
  const actions = dialog(page).locator('.cart-line__actions').first()
  for (const name of ['Restar Combo A lo pobre Black', 'Sumar Combo A lo pobre Black', 'Editar Combo A lo pobre Black', 'Eliminar Combo A lo pobre Black']) {
    const box = await actions.getByRole('button', { name }).boundingBox()
    expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(48)
  }
  await expect(dialog(page).getByRole('button', { name: /Completar compra/ })).toHaveText('Completar compra')
  expect(await dialog(page).evaluate(node => getComputedStyle(node).scrollbarWidth)).toBe('none')
})

test('PF-08 el acceso al asistente es un icono junto al título del diálogo', async ({ page }) => {
  await openCart(page)
  const launcher = dialog(page).locator('.dialog-heading').getByRole('button', { name: 'Escribir al asistente' })
  await expect(launcher).toHaveAttribute('title', 'Escribir al asistente')
  const box = await launcher.boundingBox()
  expect(box.width).toBeGreaterThanOrEqual(48)
  expect(box.height).toBeGreaterThanOrEqual(48)
  await expect(dialog(page).locator('.dialog-content').getByRole('button', { name: 'Escribir al asistente' })).toHaveCount(0)
  await launcher.click()
  await expect(dialog(page).getByRole('textbox', { name: /instrucción para el asistente/ })).toBeFocused()
})

test('PF-13 y PF-14 cambiar de distrito no concatena direcciones y centra el mapa sin enviar el punto', async ({ page }) => {
  await openCart(page)
  await dialog(page).getByRole('button', { name: /Completar compra/ }).click()
  await page.getByLabel('Correo electrónico').fill('pedido@example.test')
  await page.getByRole('button', { name: /Continuar a Envío/ }).click()
  await page.getByRole('radio', { name: /Delivery/ }).check()
  await expect(page.getByRole('button', { name: /^(Miraflores|La Molina|Los Olivos)$/ })).toHaveCount(0)
  await page.getByLabel('Dirección', { exact: true }).fill('Calle de prueba 100')
  const district = page.getByLabel('Distrito')
  const map = page.locator('.delivery-map__surface')
  for (const [value, label] of [['miraflores', 'Miraflores'], ['la molina', 'La Molina'], ['los olivos', 'Los Olivos']]) {
    await district.selectOption(value)
    await expect(map).toHaveAttribute('data-district', label)
  }
  await expect(page.getByLabel('Dirección', { exact: true })).toHaveValue('Calle de prueba 100')
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bb_ad')))
  expect(stored).toMatchObject({ text: 'Calle de prueba 100, Los Olivos', address: 'Calle de prueba 100', district: 'los olivos', coordinates: { lat: -11.976, lon: -77.0708 } })
  await page.getByRole('button', { name: /^Punto de entrega/ }).press('ArrowUp')
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bb_ad')).coordinates.lat)).toBeGreaterThan(-11.976)
  await page.getByRole('button', { name: 'Acercar mapa' }).click()
  await expect(map).toHaveAttribute('data-zoom', '16')
  await expect(page.locator('.delivery-map__attribution')).toContainText('OpenStreetMap')
  expect(tileRequests.length).toBeGreaterThan(0)
  for (const url of tileRequests) expect(url).toMatch(/^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/)
  await page.getByRole('button', { name: /Continuar a confirmar/ }).click()
  await expect(page.getByText('Entrega: Calle de prueba 100, Los Olivos')).toBeVisible()
})

test('PF-17 Yape y Plin muestran un QR ilustrativo sin número de pago', async ({ page }) => {
  await openCart(page)
  await dialog(page).getByRole('button', { name: /Completar compra/ }).click()
  await page.getByLabel('Correo electrónico').fill('pedido@example.test')
  await page.getByRole('button', { name: /Continuar a Envío/ }).click()
  await page.getByRole('button', { name: /Continuar a confirmar/ }).click()
  await page.getByRole('radio', { name: /Yape \/ Plin/ }).check()
  await expect(page.getByRole('img', { name: 'QR ilustrativo de Yape. No se puede escanear.' })).toBeVisible()
  await page.getByRole('radio', { name: 'Plin', exact: true }).check()
  await expect(page.getByRole('img', { name: 'QR ilustrativo de Plin. No se puede escanear.' })).toBeVisible()
  await expect(page.getByText(/999 888 777/)).toHaveCount(0)
  await expect(page.getByText(/no se puede escanear\. No se realiza ningún cargo/)).toBeVisible()
  await page.getByLabel(/Código de aprobación/).fill('123456')
  await page.getByRole('button', { name: /Confirmar y pagar/ }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bb_orders') ?? '[]').length)).toBe(1)
})

test('PF-12 favoritos usa corazón rojo relleno sobre fondo neutro y comunica el estado', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const button = page.getByRole('button', { name: 'Agregar a favoritos: Combo Extrema Black' })
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await button.click()
  const selected = page.getByRole('button', { name: 'Quitar de favoritos: Combo Extrema Black' })
  await expect(selected).toHaveAttribute('aria-pressed', 'true')
  await page.mouse.move(0, 0)
  await expect.poll(() => selected.evaluate(node => ({ background: getComputedStyle(node).backgroundColor, border: getComputedStyle(node).borderColor, fill: node.querySelector('svg').getAttribute('fill') }))).toEqual({ background: 'rgb(255, 255, 255)', border: 'rgb(229, 25, 45)', fill: 'currentColor' })
})

test('PF-10 el pie comercial se oculta en móvil y sus accesos esenciales siguen en Cuenta', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator('.site-footer')).toBeHidden()
  await page.getByRole('navigation', { name: 'Navegación móvil' }).getByRole('button', { name: 'Cuenta' }).click()
  const help = page.getByRole('navigation', { name: 'Ayuda e información' })
  await expect(help.getByRole('button')).toHaveText([/Sobre este prototipo/, /Declaración de accesibilidad/, /Datos personales/, /Términos/, /Libro de Reclamaciones/])
  await help.getByRole('button', { name: /Sobre este prototipo/ }).click()
  await expect(dialog(page)).toContainText('prototipo académico no oficial')
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.locator('.site-footer')).toBeVisible()
})

test('PF-18 el carrusel usa indicadores y un icono compacto de pausa', async ({ page }) => {
  await page.goto('/')
  const pause = page.getByRole('button', { name: 'Pausar rotación' })
  await expect(pause).toHaveAttribute('title', 'Pausar rotación')
  const box = await pause.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48)
  expect((await pause.textContent()).trim()).toBe('')
  await pause.click()
  await expect(page.getByRole('button', { name: 'Reanudar rotación' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Promoción \d de 3/ })).toHaveCount(3)
  expect(await page.locator('.category-strip__list').evaluate(node => getComputedStyle(node).display)).toBe('grid')
})

test('PF-20 el panel de accesibilidad tiene dos pestañas, accesos en una fila y un reporte descargable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await expect(dialog(page).getByRole('tab')).toHaveText(['Visualización', 'Lectura en voz alta'])
  const speak = await dialog(page).getByRole('button', { name: 'Hablar con el asistente' }).boundingBox()
  const write = await dialog(page).getByRole('button', { name: 'Escribir al asistente' }).boundingBox()
  expect(Math.abs(speak.y - write.y)).toBeLessThan(2)
  await dialog(page).getByRole('tab', { name: 'Lectura en voz alta' }).click()
  await expect(dialog(page).getByRole('heading', { name: 'Asistente de voz y texto' })).toBeVisible()
  await dialog(page).getByRole('tab', { name: 'Lectura en voz alta' }).press('ArrowLeft')
  await expect(dialog(page).getByRole('tab', { name: 'Visualización' })).toBeFocused()
  await dialog(page).getByText('Fuente de alta legibilidad').click()
  await expect(page.locator('html')).toHaveAttribute('data-hl', 'on')
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(/Atkinson Hyperlegible.*Verdana.*Arial/)
  await dialog(page).getByRole('button', { name: 'Auditar esta página' }).click()
  await expect(dialog(page).getByText('Reglas aprobadas')).toBeVisible()
  await expect(dialog(page).getByText(/Página: Inicio/)).toBeVisible()
  const download = page.waitForEvent('download')
  await dialog(page).getByRole('button', { name: 'Descargar JSON' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^auditoria-axe-\d{4}-\d{2}-\d{2}\.json$/)
  const report = JSON.parse(await (await file.createReadStream()).toArray().then(chunks => Buffer.concat(chunks).toString('utf8')))
  expect(Object.keys(report)).toEqual(['herramienta', 'pagina', 'fecha', 'etiquetas', 'infracciones', 'reglasAprobadas', 'pendientesRevisionManual', 'nota'])
  expect(report.nota).toMatch(/No equivale/)
  expect(JSON.stringify(report)).not.toMatch(/value=|<input|pedido@/)
})
