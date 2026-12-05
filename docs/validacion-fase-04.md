# Bembos v4.0 · Guía de validación y entrega

## Resultado técnico de la Fase 04

El punto de restauración es `b781e12` en `feature/bembos-ihm-v4`. Las correcciones de la Fase 04 se consolidan en el commit local de cierre. El paquete `bembos-fase-04-evidencias.zip`, conservado en `D:\project_bembos\evidencias-bembos-v4\archivo-local\` y con copia de trabajo ignorada en `.playwright-mcp/`, reúne 16 estados representativos y los resultados de axe-core y de la matriz de resoluciones. Incluye Inicio y Carta de la Fase 03, y las capturas posteriores de la compilación verificada.

| Estado | Comprobación | Resultado |
| --- | --- | --- |
| Aprobado | `npm.cmd test`, compilación y regresiones | 38 pruebas unitarias y 39 regresiones Playwright, incluidas las 31 heredadas. Las 39 pasaron en desarrollo y con `npm.cmd run preview`. |
| Aprobado | Flujos comerciales | Búsqueda, catálogo y promos, configuración, edición rápida y completa, cupón, Deshacer, persistencia, T4, asistente por texto y voz simulada, checkout y seguimiento. |
| Aprobado | Reajuste en navegador | Chromium en 320, 360, 390, 430, 760, 761, 768, 1024 y 1440 px, con texto al 100 % y 200 %. Pasaron recorridos representativos en Chrome y Edge de escritorio, también con emulación móvil. |
| Conforme en el alcance comprobado | WCAG 2.1 AA | Axe-core sin infracciones automáticas en 19 estados. Pruebas específicas de nombres, flechas en opciones de entrega y pago, foco y Escape en el panel, colores de alto contraste y reajuste. Comprobación de 44 × 44 px en los cinco controles de navegación móvil. |
| No conforme, corregido y vuelto a probar | Regresiones reproducidas | Clave de edición que seguía activa, confirmación con domicilio inválido, uso de GPS, falta de control directo para detener voz, desbordamiento al 200 %, acciones recortadas al girar y errores de semántica o nombres de controles. |
| Pendiente de revisión manual | Accesibilidad, dispositivos y evaluación | Contraste sobre imágenes, atributos y nombres señalados como incompletos por axe, Android e iPhone físicos, lector de pantalla, reconocimiento físico, síntesis audible y sesiones con participantes. |
| No aplicado en este entorno | WebKit y despliegue externo | El ejecutable de WebKit no estaba instalado. La prueba de producción se hizo en la vista previa local. |

En los recorridos instrumentados no se observaron excepciones de JavaScript ni errores HTTP de recursos locales. Las solicitudes a Google Fonts y OpenStreetMap se interceptaron para comprobar el funcionamiento independiente de esos servicios. La advertencia de Vite corresponde al archivo de auditoría diferido de axe-core, de 678.39 kB sin comprimir.

## Demostración y condiciones iniciales

1. Ejecuta `npm.cmd run build` y `npm.cmd run preview`. Abre la URL mostrada en la terminal. Puedes usar `npm.cmd run dev` durante la preparación.
2. Abre una ventana privada nueva para cada tarea independiente. Cierra todas las ventanas privadas del mismo perfil antes de la siguiente ejecución, o usa un perfil de pruebas vacío. Para T2 y T3, conserva el carrito de la tarea anterior si la sesión se plantea como un solo recorrido.
3. Elige **Retiro en tienda → La Fontana** como punto de partida, excepto cuando T4 indique **Las Gardenias**. Usa datos ficticios y deja el ajuste de texto y el contraste en su valor inicial, salvo en la comprobación de accesibilidad.

| Tarea | Recorrido reproducible | Resultado que se debe observar |
| --- | --- | --- |
| T1 · Personalización | En **Carta → Black Week**, abre **Combo A lo pobre Black**. Elige hamburguesa mediana, Papa Grande e Inca Kola Zero personal. Deja salsas y extras vacíos, revisa y añade una unidad. | Una línea, preferencias correctas y S/ 20.90 en La Fontana. El configurador exige las opciones obligatorias antes de continuar. |
| T2 · Edición | En el carrito de T1, pulsa **Editar** (edición rápida), cambia solo a Papa Mediana, comprueba el total y guarda. | La misma línea queda en S/ 18.90. La cantidad, hamburguesa y bebida se conservan. |
| T3 · Checkout | Con el carrito de T2, entra en **Completar compra**, usa `pedido@example.test`, confirma el retiro y elige Tarjeta. Usa `4111 1111 1111 1111`, `Titular de prueba`, `12/99` y `123`. | Aparecen un código de pedido y su seguimiento simulado. El carrito queda vacío. |
| T4 · Opción agotada | Prepara T1 en La Fontana y cambia el retiro a Las Gardenias. Comprueba el bloqueo de compra. En una ejecución cambia a Papa Mediana. Reinicia T1 y repite cambiando de local a La Fontana. | Papa Mediana permite pagar en Las Gardenias por S/ 18.90. La Fontana permite conservar Papa Grande por S/ 20.90. El resto de preferencias se conserva. |
| T5 · Comparación de rutas | En La Fontana, prepara **A lo pobre Black** y **Queso Tocino Black** en ejecuciones independientes. Usa una unidad, hamburguesa mediana, Papa Grande, Inca Kola Zero personal, sin salsas ni extras. Cambia solo a Papa Mediana mediante **Editar** (edición rápida) en una ejecución y, en la otra, **Editar → Abrir edición completa por pasos**. En una evaluación, alterna la asignación de combo y ruta. | A lo pobre baja de S/ 20.90 a S/ 18.90 y Queso Tocino de S/ 21.90 a S/ 19.90. Queda una unidad y una sola línea por ejecución. |
| T5b · Asistente | En La Fontana, escribe o dicta «Quiero dos combos A lo pobre con hamburguesas medianas, papas grandes e Inca Kola Zero en ambos». Revisa el borrador, responde una aclaración si aparece y pulsa **Confirmar y agregar** o di «Confirma». | El carrito permanece vacío hasta la confirmación. Al confirmar quedan dos unidades por S/ 41.80. Repetir la confirmación no duplica el pedido. |

## Validación física pendiente

| Entorno | Comprobación |
| --- | --- |
| Chrome en Android y Safari en iPhone | Repite T1–T4 en vertical y horizontal. Conserva carrito y borrador al girar, revisa que el teclado virtual deje accesibles el campo, guardar y confirmar, y comprueba las zonas seguras y la barra inferior. Repite al 200 % y en alto contraste. |
| NVDA, TalkBack o VoiceOver | Desde Inicio, recorre la barra de navegación y anuncia el contador. Abre Editar (edición rápida) y escucha nombre, estado inicial, cambio de precio y advertencia de agotado. Comprueba el regreso del foco o cursor de lectura al cerrar. Sigue hasta un error de checkout, corrígelo y confirma. |
| Voz con micrófono y altavoz físicos | Abre Asistente sin activar la escucha. Deniega el permiso y completa T5b con texto. Repite concediendo permiso, comprueba transcripción editable y síntesis audible, navega por voz y detén la escucha. Contrasta el carrito con el de la versión escrita. |

Anota navegador, sistema, dispositivo, orientación, ajustes de accesibilidad, pasos y resultado observado. Las sesiones con participantes, las métricas de usabilidad y la evaluación con tecnologías de asistencia requieren registros propios.

## Inventario para el prototipo académico

| Componente | Estados que conviene documentar |
| --- | --- |
| `Header`, `MobileNavigation` | Móvil y escritorio, búsqueda abierta, sección actual, ubicación, carrito con unidades, voz activa. |
| `ProductCard`, `ProductBuilderPage`, `StockLocation` | Configuración inicial, opción obligatoria, selección, precio, producto u opción agotados, alternativa y revisión final. |
| `CartDrawer`, `QuickEditSheet`, `Modal` | Carrito vacío y lleno, descuento, edición limpia y pendiente, guardar, descartar, deshacer, foco y retorno. |
| `VoiceAssistant`, `AssistantDraft`, `Fabs` | Texto, permiso denegado, escucha activa, detener, borrador en curso o pausado, aclaración, confirmación, error y alternativa de stock. |
| `CheckoutPage`, `ChoiceRadio`, `TrackingModal` | Contacto, envío, método de pago, entrada inválida, opción agotada, procesamiento y confirmación. |
| `AccessibilityPanel` | Alto contraste, 200 %, foco reforzado, alternativa escrita y resultado de auditoría. |

## Preparación para publicación estática

1. Compila con `npm.cmd run build`. Sirve `dist/` desde la raíz de un alojamiento estático con HTTPS. `npm.cmd run preview` sirve para comprobar localmente la compilación. [Guía de Vite 5](https://github.com/vitejs/vite/blob/v5.4.21/docs/guide/static-deploy.md)
2. La navegación del prototipo cambia de vista dentro de `/`. Los recursos se resuelven desde la raíz. Si se necesita publicar bajo un subdirectorio, revisa primero las referencias `/products/...` y vuelve a probar los recursos en esa ruta.
3. En el entorno publicado, verifica carta, imágenes, edición rápida, persistencia del carrito después de recargar, asistente y confirmación. Para voz, prueba soporte y permisos en cada navegador. El análisis de la orden es local. El proveedor de reconocimiento puede procesar el audio fuera del dispositivo. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)
4. La configuración no requiere variables de entorno; `VITE_MAPTILER_API_KEY` es opcional (ver `.env.example`). Google Fonts es externa y tiene fuentes alternativas. El mapa de entrega pide teselas de OpenStreetMap centradas en el distrito elegido, con un fondo local y un aviso con «Reintentar mapa» cuando no están disponibles, sin reintentos automáticos; el punto marcado no se envía a servicios externos. Usa datos ficticios en las pruebas y borra los datos del sitio al terminar una sesión compartida.
