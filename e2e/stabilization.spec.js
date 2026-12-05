import { devices, expect, test } from '@playwright/test'
import axe from 'axe-core'

const demoLine = { k: 'combo|regular', id: 'demo', n: 'Combo de prueba', u: 24, q: 2, o: 'Regular' }
const cartButton = page => page.getByRole('button', { name: /^Carrito,/ })
const dialog = page => page.getByRole('dialog')
const input = page => page.getByRole('textbox', { name: /instrucción para el asistente/ })

async function openCart(page) {
  await cartButton(page).click()
  await expect(dialog(page)).toHaveAccessibleName('Tu carrito')
}

async function command(page, value) {
  await input(page).fill(value)
  await input(page).press('Enter')
}

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => route.request().url().startsWith(baseURL)
    ? route.continue() : route.abort())
  await page.addInitScript(() => {
    window.SpeechRecognition = undefined
    window.webkitSpeechRecognition = undefined
  })
})

test('el checkout vacío conserva el asistente y comunica el requisito', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: /Hablar con el asistente/ }).click()
  await command(page, 'ir a pagar')
  await expect(input(page)).toBeVisible()
  await expect(page.getByRole('alert')).toContainText(/agrega productos/i)
  await expect(page.locator('#checkout-title')).toHaveCount(0)
})

test('el asistente recibe texto dentro del carrito y devuelve el foco al cerrar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: /Hablar con el asistente/ }).click()
  await openCart(page)
  await expect(dialog(page).getByRole('textbox', { name: /instrucción para el asistente/ })).toBeVisible()
  await command(page, 'ver resumen del carrito')
  const assistant = dialog(page).getByRole('group', { name: 'Asistente de voz Bembos' })
  await expect(assistant.getByRole('status')).toContainText(/0 productos.*total/i)
  await page.keyboard.press('Tab')
  expect(await dialog(page).evaluate(node => node.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await expect(cartButton(page)).toBeFocused()
})

test('el asistente dentro de Accesibilidad conserva el foco y los nombres accesibles', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  const launcher = dialog(page).getByRole('button', { name: 'Escribir al asistente' })
  await launcher.click()
  await expect(input(page)).toBeFocused()
  await page.addScriptTag({ content: axe.source })
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document.querySelector('[role="dialog"]'), {
      runOnly: ['aria-dialog-name', 'aria-valid-attr-value', 'button-name', 'label', 'duplicate-id-aria', 'label-content-name-mismatch'],
    })
    return result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))
  })
  expect(violations).toEqual([])
  await dialog(page).getByRole('button', { name: /Minimizar asistente/ }).click()
  await expect(launcher).toBeFocused()
  await launcher.click()
  await command(page, 'abrir carrito')
  await expect(dialog(page)).toHaveAccessibleName('Tu carrito')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /Abrir accesibilidad/ })).toBeFocused()
})

test('la auditoría de página alcanza controles fuera del diálogo', async ({ page }) => {
  await page.goto('/')
  await page.locator('main').evaluate(main => {
    const button = document.createElement('button')
    button.id = 'audit-background-fixture'
    button.style.cssText = 'display:block;width:32px;height:32px'
    main.prepend(button)
  })
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: 'Auditar esta página' }).click()
  await expect(dialog(page).getByText('Reglas aprobadas')).toBeVisible()
  await expect(dialog(page).getByText('#audit-background-fixture', { exact: true })).toBeAttached()
})

test('un comando escrito de cantidad modifica el carrito desde el personalizador', async ({ page }) => {
  await page.addInitScript(line => localStorage.setItem('bb_cart', JSON.stringify([line])), demoLine)
  await page.goto('/')
  await page.getByRole('button', { name: /^Agregar Combo A lo pobre/i }).first().click()
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: /Hablar con el asistente/ }).click()
  await command(page, 'Agregar una unidad a Combo de prueba')
  await expect(page.locator('#product-page-title')).toContainText(/A lo pobre/i)
  await expect(cartButton(page)).toHaveAccessibleName(/3 productos/)
  await command(page, 'Quitar una unidad de Combo de prueba')
  await expect(cartButton(page)).toHaveAccessibleName(/2 productos/)
  await command(page, 'Ir a pagar')
  await expect(page.locator('#checkout-title')).toContainText('Completa tu pedido')
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: /Hablar con el asistente/ }).click()
  await command(page, 'Paso siguiente')
  await expect(page.getByRole('alert').filter({hasText: /correo válido/})).toBeVisible()
  await page.getByLabel('Correo electrónico').fill('prueba@example.test')
  await command(page, 'Paso siguiente')
  await expect(page.getByRole('heading', { name: 'Envío', exact: true })).toBeVisible()
  await command(page, 'Volver un paso')
  await expect(page.getByRole('heading', { name: 'Mi pedido', exact: true })).toBeVisible()
})

test('un evento de voz simulado ejecuta el comando, emite una respuesta y permite detener la escucha', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    window.testSpeech = []
    window.testRecognitionStarts = 0
    Object.defineProperty(window, 'speechSynthesis', { value: {
      cancel() {},
      speak(utterance) {
        window.testSpeech.push(utterance.text)
        utterance.onstart?.()
        setTimeout(() => utterance.onend?.(), 0)
      },
    }, configurable: true })
    window.SpeechRecognition = class {
      start() {
        window.testRecognition = this
        window.testRecognitionStarts += 1
        setTimeout(() => this.onstart?.(), 0)
      }
      stop() { setTimeout(() => this.onend?.(), 0) }
      abort() { this.stop() }
    }
  })
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: /Hablar con el asistente/ }).click()
  const assistant = page.getByRole('group', { name: 'Asistente de voz Bembos' })
  await expect(assistant.getByRole('status')).toContainText(/te estoy escuchando/i)
  await expect.poll(() => page.evaluate(() => window.testRecognitionStarts)).toBeGreaterThanOrEqual(2)
  await page.evaluate(() => window.testRecognition.onresult({
    resultIndex: 0, results: [[{ transcript: 'abrir carrito' }]],
  }))
  await expect(dialog(page)).toHaveAccessibleName('Tu carrito')
  expect(await page.evaluate(() => window.testSpeech)).toContain('Abriendo el carrito.')
  await dialog(page).getByRole('button', { name: /Detener voz.*manos libres/ }).click()
  await expect(dialog(page).getByRole('button', { name: /Activar voz continua.*manos libres/ })).toHaveAttribute('aria-pressed', 'false')
})

test('se puede detener el micrófono desde escritorio después de navegar por voz', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: {
      cancel() {}, pause() {}, resume() {},
      speak(utterance) { utterance.onstart?.(); setTimeout(() => utterance.onend?.(), 0) },
    }, configurable: true })
    window.SpeechRecognition = class {
      start() { window.testRecognition = this; this.onstart?.() }
      abort() { window.testRecognitionStopped = true }
      stop() { this.abort() }
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: /Hablar con el asistente/ }).click()
  const assistant = page.getByRole('group', { name: 'Asistente de voz Bembos' })
  await expect(assistant.getByRole('status')).toContainText(/te estoy escuchando/i)
  await page.evaluate(() => window.testRecognition.onresult({
    resultIndex: 0, results: [[{ transcript: 'abre el menú' }]],
  }))
  await expect(page.getByRole('heading', { name: 'Menú', exact: true })).toBeVisible()
  await expect(assistant).toBeHidden()
  const stop = page.getByRole('button', { name: 'Detener escucha continua' })
  await stop.click({ timeout: 4000 })
  await expect(stop).toBeHidden()
  expect(await page.evaluate(() => window.testRecognitionStopped)).toBe(true)
})

test('las modalidades y los métodos de pago del checkout se seleccionan con flechas', async ({ page }) => {
  await page.addInitScript(line => {
    localStorage.setItem('bb_cart', JSON.stringify([line]))
    localStorage.setItem('bb_ad', JSON.stringify({ type:'retiro', localCode:'2138', local:'La Fontana', text:'La Fontana' }))
  }, demoLine)
  await page.goto('/')
  await page.getByRole('button', { name:'Retiro: La Fontana',exact:true }).click()
  await dialog(page).getByRole('radio', { name:'Retiro en tienda',exact:true }).press('ArrowLeft')
  await expect(dialog(page).getByRole('radio', { name:'Delivery',exact:true })).toBeChecked()
  await dialog(page).getByRole('button', { name:'Cerrar',exact:true }).click()
  await openCart(page)
  await dialog(page).getByRole('button', { name:/Completar compra/ }).click()
  await page.getByLabel('Correo electrónico').fill('prueba@example.test')
  await page.getByRole('button', { name:/Continuar a Envío/ }).click()
  const withdrawal=page.getByRole('radio', { name:/Retiro en tienda/ })
  await withdrawal.press('ArrowLeft')
  const delivery=page.getByRole('radio', { name:/Delivery a domicilio/ })
  await expect(delivery).toBeChecked({timeout:2400})
  await expect(delivery).toBeFocused()
  await delivery.press('ArrowRight')
  await expect(withdrawal).toBeChecked()
  await page.getByRole('button', { name:/Continuar a confirmar/ }).click()
  await page.getByRole('radio', { name:/Tarjeta/ }).press('ArrowRight')
  const wallet=page.getByRole('radio', { name:/Yape \/ Plin/ })
  await expect(wallet).toBeChecked()
  await expect(wallet).toBeFocused()
  await page.getByRole('radio', { name:'Yape',exact:true }).press('ArrowRight')
  await expect(page.getByRole('radio', { name:'Plin',exact:true })).toBeChecked()
})

test('una respuesta escrita ordinal resuelve las opciones similares', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: /Hablar con el asistente/ }).click()
  await command(page, 'abre Combo Black')
  const choices = page.getByRole('region', { name: /opciones similares/ })
  const second = choices.getByRole('button').nth(1)
  await expect(second).toBeVisible()
  const productName = (await second.innerText()).replace(/^2\.\s*/,'')
  await command(page, 'la segunda')
  await expect(page.locator('#product-page-title')).toHaveText(productName)
})

test('un comando de carrito con número no se interpreta como respuesta a una ambigüedad', async ({ page }) => {
  await page.addInitScript(line => localStorage.setItem('bb_cart', JSON.stringify([
    line, { ...line, k: 'b3|regular', id: 'b3', n: 'Combo A lo pobre Black' },
  ])), demoLine)
  await page.goto('/')
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: /Hablar con el asistente/ }).click()
  await command(page, 'abre Combo Black')
  await expect(page.getByRole('region', { name: /opciones similares/ })).toBeVisible()
  await command(page, 'editar producto 2')
  await expect(page.locator('#product-page-title')).toHaveText('Combo A lo pobre Black')
  await expect(page.getByRole('button', { name: 'Cancelar edición' }).first()).toBeVisible()
})

test('ir al checkout desde una edición no deja otra ficha en modo edición', async ({ page }) => {
  await page.addInitScript(line => localStorage.setItem('bb_cart', JSON.stringify([
    { ...line, k: 'b3|regular', id: 'b3', n: 'Combo A lo pobre Black' },
  ])), demoLine)
  await page.goto('/')
  await openCart(page)
  await dialog(page).getByRole('button', { name: /Editar Combo A lo pobre Black/ }).click()
  await dialog(page).getByRole('button', { name: /Abrir edición completa/ }).click()
  await page.getByRole('button', { name: /Abrir accesibilidad/ }).click()
  await dialog(page).getByRole('button', { name: /Hablar con el asistente/ }).click()
  await command(page, 'Ir a pagar')
  await expect(page.locator('#checkout-title')).toContainText('Completa tu pedido')
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Menú', exact: true }).click()
  await page.getByRole('button', { name: /^Agregar Combo A lo pobre/i }).first().click()
  await expect(page.locator('#product-page-title')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cancelar edición' })).toHaveCount(0)
})

test('terminar la compra simulada descarta Deshacer y los datos de tarjeta', async ({ page }) => {
  await page.addInitScript(line => {
    localStorage.setItem('bb_cart', JSON.stringify([
      { ...line, k: 'removed', n: 'Producto retirado' }, line,
    ]))
    localStorage.setItem('bb_ad', JSON.stringify({
      type: 'retiro', text: 'Jockey Plaza', local: 'Jockey Plaza',
    }))
  }, demoLine)
  await page.goto('/')
  await openCart(page)
  await dialog(page).getByRole('button', { name: 'Eliminar Producto retirado' }).click()
  await expect(dialog(page).getByRole('button', { name: 'Deshacer' })).toBeVisible()
  await dialog(page).getByRole('button', { name: /Completar compra/ }).click()
  await page.getByLabel('Correo electrónico').fill('prueba@example.test')
  await page.getByRole('button', { name: /Continuar a Envío/ }).click()
  await page.getByRole('button', { name: /Continuar a confirmar/ }).click()
  await page.getByLabel('Número de tarjeta').fill('4111111111111111')
  await page.getByLabel('Nombre del titular').fill('Titular de Prueba')
  await page.getByLabel('Vencimiento').fill('1299')
  await page.getByLabel('CVV').fill('9612')
  await page.getByRole('button', { name: /Confirmar y pagar/ }).click()
  await expect(dialog(page)).toBeVisible()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bb_orders') ?? '[]').length)).toBe(1)
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/4111|9612|Titular de Prueba/)
  await dialog(page).getByRole('button', { name: 'Cerrar', exact: true }).click()
  await openCart(page)
  await expect(dialog(page).getByRole('button', { name: 'Deshacer' })).toHaveCount(0)
})

test('la cuenta demo elimina credenciales heredadas y no guarda contraseñas', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('bb_users', JSON.stringify([{ e: 'prueba@example.test', p: 'LEGACY_FIXTURE' }]))
    localStorage.setItem('bb_user', JSON.stringify({ n: 'Perfil anterior', e: 'prueba@example.test' }))
  })
  await page.goto('/')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('bb_users'))).toBeNull()
  expect(await page.evaluate(() => localStorage.getItem('bb_user'))).toBeNull()
  await page.getByRole('button', { name: /Iniciar Sesión/ }).click()
  await page.getByLabel('Correo electrónico').fill('cliente@example.test')
  await page.getByLabel('Contraseña').fill('incorrecta')
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: /incorrectos/ })).toBeVisible()
  await expect(page.getByLabel('Contraseña')).toHaveValue('')
  await page.getByRole('button', { name: /Completar con credenciales de prueba/ }).click()
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/Demo2026|incorrecta/)
  await page.getByRole('button', { name: /Hola, Cliente de prueba/ }).click()
  await page.getByRole('button', { name: /Cerrar sesión/ }).click()
  await page.getByRole('button', { name: /Entrar como cliente de prueba/ }).click()
  await page.getByRole('button', { name: /Hola, Cliente de prueba/ }).click()
  await page.getByRole('button', { name: /Cerrar sesión/ }).click()
  await expect(page.getByRole('heading', { name: /Cuenta demostrativa/ })).toBeVisible()
})

test.describe('móvil táctil', () => {
  const { defaultBrowserType, ...pixel } = devices['Pixel 7']
  test.use(pixel)

  test('personaliza un combo, edita el carrito y combina la línea restaurada', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'BLACK WEEK' })).toBeVisible()
    await page.getByRole('navigation', { name: 'Navegación móvil' }).getByRole('button', { name: 'Carta', exact: true }).tap()
    await expect(page.getByRole('heading', { name: 'Menú', exact: true })).toBeVisible()
    const product = page.getByRole('button', { name: /^Agregar Combo A lo pobre/i }).first()
    async function addCombo() {
      await product.tap()
      await expect(page.locator('#product-page-title')).toContainText(/A lo pobre/i)
      await expect(page.getByRole('button', { name: /tamaño real en AR|comparar escala/i })).toHaveCount(0)
      for (let step = 0; step < 4; step++) {
        if (step < 3) await page.locator('.choice-card label').first().tap()
        await page.getByRole('button', { name: 'Siguiente paso', exact: true }).tap()
      }
      await page.getByRole('button', { name: /Revisar/i }).first().tap()
      await page.getByRole('button', { name: /^Agregar S\//i }).tap()
      await expect(dialog(page)).toHaveAccessibleName('Producto agregado al carrito')
      await expect(dialog(page).getByRole('button', { name: 'Ver carrito' })).toBeFocused()
      await dialog(page).getByRole('button', { name: 'Seguir comprando' }).tap()
    }
    await addCombo()
    await openCart(page)
    await dialog(page).getByRole('button', { name: /^Editar / }).tap()
    await dialog(page).getByRole('button', { name: /Abrir edición completa/ }).tap()
    for (let step = 0; step < 4; step++) {
      await page.getByRole('button', { name: 'Siguiente paso', exact: true }).tap()
    }
    await page.getByRole('button', { name: 'Revisar resumen', exact: true }).tap()
    await page.getByRole('button', { name: 'Sumar cantidad' }).tap()
    await page.getByRole('button', { name: /^Guardar cambios/ }).tap()
    await expect(dialog(page)).toContainText('2 productos')
    await dialog(page).getByRole('button', { name: /^Eliminar / }).tap()
    await dialog(page).getByRole('button', { name: 'Ver menú' }).tap()
    await addCombo()
    await openCart(page)
    await dialog(page).getByRole('button', { name: 'Deshacer' }).tap()
    await expect(dialog(page).getByRole('article')).toHaveCount(1)
    await expect(dialog(page)).toContainText('3 productos')
  })
})
