import { expect, test } from '@playwright/test'

const line = { k: 'b3|x', id: 'b3', n: 'Combo A lo pobre Black', u: 20.9, q: 1, o: 'A lo pobre Mediana, Papa Grande, Inca Kola Zero personal', mode: 'retiro' }
const dialog = page => page.getByRole('dialog')
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')

async function setup(page, baseURL, tiles = 'abort') {
  const requests = []
  await page.route('**/*', route => {
    const request = route.request(), url = request.url()
    if (url.startsWith(baseURL)) return route.continue()
    if (url.includes('tile.openstreetmap.org')) {
      requests.push({ url, referer: request.headers().referer })
      if (tiles === '403') return route.fulfill({ status: 403, contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': '*' } })
      if (tiles === 'ok') return route.fulfill({ status: 200, contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': '*' } })
    }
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
  return requests
}

async function toDelivery(page) {
  await page.goto('/')
  await page.getByRole('button', { name: /^Carrito,/ }).first().click()
  await dialog(page).getByRole('button', { name: /Completar compra/ }).click()
  await page.getByLabel('Correo electrónico').fill('pedido@example.test')
  await page.getByRole('button', { name: /Continuar a Envío/ }).click()
  await page.getByRole('radio', { name: /Delivery/ }).check()
  await page.getByLabel('Dirección', { exact: true }).fill('Calle de prueba 100')
  await page.getByLabel('Distrito').selectOption('barranco')
}

test('CF-01 la pausa está dentro del banner y los indicadores debajo', async ({ page, baseURL }) => {
  await setup(page, baseURL)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const hero = await page.locator('.promo-hero').boundingBox()
  const pause = page.getByRole('button', { name: 'Pausar rotación' })
  const box = await pause.boundingBox()
  expect(box.x + box.width).toBeLessThanOrEqual(hero.x + hero.width)
  expect(box.y + box.height).toBeLessThanOrEqual(hero.y + hero.height)
  expect(box.x).toBeGreaterThan(hero.x + hero.width / 2)
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  const dots = await page.locator('.promo-carousel__dots').boundingBox()
  expect(dots.y).toBeGreaterThanOrEqual(hero.y + hero.height)
  await pause.click()
  await expect(page.getByRole('button', { name: 'Reanudar rotación' })).toHaveAttribute('title', 'Reanudar rotación')
})

for (const [width, fs] of [[1440, 100], [1440, 200], [390, 100], [390, 200]]) {
  test(`CF-02 y CF-05 la categoría tiene H1 y filtros sin barra visible a ${width} px y ${fs} %`, async ({ page, baseURL }) => {
    await setup(page, baseURL)
    await page.addInitScript(size => localStorage.setItem('bb_a11y', JSON.stringify({ m: 'std', fs: size, sp: false, hl: false, simple: false, fv: true, hoverRead: false, speechRate: 1 })), fs)
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Combos' }).first().click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Combos')
    const toolbar = page.getByRole('toolbar', { name: 'Filtrar por categoría' })
    const style = await toolbar.evaluate(node => ({ scrollbar: getComputedStyle(node).scrollbarWidth, overflow: node.scrollWidth > node.clientWidth }))
    if (width > 760) expect(style.overflow).toBe(false)
    else expect(style.scrollbar).toBe('none')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    await toolbar.getByRole('button', { name: /Combos/ }).focus()
    await page.keyboard.press('End')
    const last = toolbar.getByRole('button', { name: /Loncherita/ })
    await expect(last).toBeFocused()
    await expect(last).toBeInViewport()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Loncherita/)
  })
}

test('CF-05 la página de categoría no tiene infracciones ni aria-label prohibidos', async ({ page, baseURL }) => {
  await setup(page, baseURL)
  await page.goto('/')
  await page.getByRole('button', { name: 'Combos' }).first().click()
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const result = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })
    return { violations: r.violations.map(v => v.id), incomplete: r.incomplete.map(v => v.id) }
  })
  expect(result.violations).toEqual([])
  expect(result.incomplete).not.toContain('aria-prohibited-attr')
})

test('CF-03 las pestañas tienen el mismo ancho y contenido centrado', async ({ page, baseURL }) => {
  await setup(page, baseURL)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  const tabs = await dialog(page).getByRole('tab').evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect(), style = getComputedStyle(node)
    return { width: Math.round(box.width), height: Math.round(box.height), justify: style.justifyContent, align: style.alignItems }
  }))
  expect(tabs).toHaveLength(2)
  expect(Math.abs(tabs[0].width - tabs[1].width)).toBeLessThanOrEqual(1)
  expect(tabs[0].height).toBe(tabs[1].height)
  for (const tab of tabs) expect(tab).toMatchObject({ justify: 'center', align: 'center' })
})

for (const width of [820, 1440]) for (const fs of [100, 200]) {
  test(`el foco permanece bajo la cabecera al avanzar y retroceder a ${width} px y ${fs} %`, async ({ page, baseURL }) => {
    await setup(page, baseURL)
    await page.setViewportSize({ width, height: 900 })
    await page.addInitScript(size => localStorage.setItem('bb_a11y', JSON.stringify({ m: 'std', fs: size, fv: true })), fs)
    await page.goto('/')
    await page.getByRole('button', { name: 'Combos', exact: true }).first().click()
    await page.getByRole('toolbar').getByRole('button').first().focus()
    for (const key of [...Array(12).fill('Tab'), ...Array(12).fill('Shift+Tab')]) {
      await page.keyboard.press(key)
      const bounds = await page.evaluate(() => {
        const control = document.activeElement
        const rect = control.getBoundingClientRect()
        return { inMain: Boolean(control.closest('main')), top: rect.top, bottom: rect.bottom,
          headerBottom: document.querySelector('.app-header').getBoundingClientRect().bottom }
      })
      expect(bounds.inMain).toBe(true)
      expect(bounds.top).toBeGreaterThanOrEqual(bounds.headerBottom)
      expect(bounds.bottom).toBeLessThanOrEqual(900)
    }
  })
}

test('CF-04 un 403 del proveedor no muestra teselas de error, no reintenta solo y no bloquea el pedido', async ({ page, baseURL }) => {
  const requests = await setup(page, baseURL, '403')
  await toDelivery(page)
  await expect(page.getByText(/El mapa no está disponible ahora/)).toBeVisible()
  await expect(page.locator('.delivery-map__tiles img')).toHaveCount(0)
  const afterError = requests.length
  await page.getByLabel('Distrito').selectOption('miraflores')
  await page.getByRole('button', { name: 'Acercar mapa' }).click()
  await page.waitForTimeout(300)
  expect(requests.length).toBe(afterError)
  await page.getByRole('button', { name: 'Reintentar mapa' }).click()
  await expect.poll(() => requests.length).toBe(afterError + 1)
  await page.getByRole('button', { name: /^Punto de entrega/ }).press('ArrowLeft')
  await page.getByRole('button', { name: /Continuar a confirmar/ }).click()
  await expect(page.getByText('Entrega: Calle de prueba 100, Miraflores')).toBeVisible()
})

test('CF-04 con el proveedor disponible las teselas envían Referer y se muestra la atribución', async ({ page, baseURL }) => {
  const requests = await setup(page, baseURL, 'ok')
  await toDelivery(page)
  await expect(page.locator('.delivery-map__tiles img').first()).toBeVisible()
  await expect(page.getByText(/El mapa no está disponible/)).toHaveCount(0)
  await expect(page.locator('.delivery-map__attribution')).toContainText('© OpenStreetMap')
  expect(requests.length).toBeGreaterThan(1)
  for (const request of requests) expect(request.referer).toBeTruthy()
})

test('los créditos del mapa no modifican el punto de entrega', async ({ page, baseURL }) => {
  await setup(page, baseURL, 'ok')
  await toDelivery(page)
  const coordinates = page.locator('.checkout-map__coordinates')
  const before = await coordinates.textContent()
  // Conserva el clic y su propagación, evitando abrir otra pestaña en la prueba.
  await page.locator('.delivery-map__attribution a').evaluate(link => link.addEventListener('click', event => event.preventDefault()))
  await page.locator('.delivery-map__attribution a').click()
  await expect(coordinates).toHaveText(before)
})

test('CF-06 la auditoría exporta un reporte imprimible con los resultados reales y conserva el JSON', async ({ page, baseURL }) => {
  await setup(page, baseURL)
  await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1 } })
  await page.goto('/')
  await page.getByRole('button', { name: 'Combos' }).first().click()
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: 'Auditar esta página' }).click()
  await expect(dialog(page).getByText('Reglas aprobadas')).toBeVisible()
  const passes = await dialog(page).locator('.a11y-audit__summary div').nth(1).locator('dd').textContent()
  await dialog(page).getByText('Ver detalles').click()
  await expect(page.locator('#audit-print')).toBeHidden()
  await dialog(page).getByRole('button', { name: 'Exportar PDF' }).click()
  expect(await page.evaluate(() => window.__printed)).toBe(1)
  await page.emulateMedia({ media: 'print' })
  const report = page.locator('#audit-print')
  await expect(report).toBeVisible()
  await expect(report).toContainText('Reporte de auditoría de accesibilidad')
  await expect(report).toContainText('Categoría: Combos')
  await expect(report).toContainText(/axe-core \d+\.\d+/)
  await expect(report.locator('.audit-print__totals p').first().locator('b')).toHaveText(passes)
  await expect(report).toContainText('no certifican la conformidad integral con WCAG')
  await expect(page.locator('.dialog-panel')).toBeHidden()
  const pdf = await page.pdf({ format: 'A4' })
  expect(pdf.subarray(0, 4).toString()).toBe('%PDF')
  await page.emulateMedia({ media: 'screen' })
  const download = page.waitForEvent('download')
  await dialog(page).getByRole('button', { name: 'Descargar JSON' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/\.json$/)
  const chunks = await (await file.createReadStream()).toArray()
  const json = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  expect(json.pagina).toBe('Categoría: Combos')
  expect(json.reglasAprobadas).toBe(Number(passes))
  expect(json.infracciones.length).toBe(Number(await report.locator('.audit-print__totals p').nth(1).locator('b').textContent()))
  expect(json.pendientesRevisionManual.length).toBe(Number(await report.locator('.audit-print__totals p').nth(2).locator('b').textContent()))
})
