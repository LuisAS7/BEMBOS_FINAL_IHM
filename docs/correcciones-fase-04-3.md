# Fase 04.3: correcciones CF-01 a CF-07

Evidencias en `D:\project_bembos\evidencias-bembos-v4\fase-04-3\`. Regresiones en `e2e/correcciones.spec.js`.

## Revisión de consolidación

- OpenStreetMap sigue siendo el proveedor predeterminado; MapTiler solo se selecciona con `VITE_MAPTILER_API_KEY`. `.env.example` no contiene claves. La comprobación HTTP detecta el 403 aunque su cuerpo sea PNG; el checkout continúa sin mapa. La prueba intercepta el proveedor y no demuestra disponibilidad externa permanente.
- Corregido un clic propagado desde los créditos del mapa: abrir la atribución ya no modifica el punto de entrega. Regresión reproducida antes de la corrección y aprobada después.
- PDF y JSON se generan desde la misma auditoría real de axe-core. El PDF utiliza la impresión del navegador. No hay elementos añadidos a la aplicación para fabricar infracciones; los elementos de prueba se inyectan exclusivamente en sesiones automatizadas.
- Se añadieron recorridos de Tab y Mayús+Tab a 820 y 1440 px, con texto al 100 % y 200 %, para comprobar que los controles enfocados quedan visibles bajo la cabecera. Se conserva el propósito de las pruebas existentes.
- Las evidencias de fases 04.2 y 04.3 están en sus carpetas permanentes externas. Los artefactos históricos de `.playwright-mcp/` también se copiaron a `D:\project_bembos\evidencias-bembos-v4\archivo-local\`, comprobando igualdad SHA-256. Ambas ubicaciones quedan fuera de Git; las copias de trabajo y los reportes de Playwright están ignorados.
- `netlify.toml` prepara compilación con Node.js 22, salida `dist/`, fallback de aplicación y Referer compatible con OSM. No se realizó conexión, push ni publicación.
- Validación final de consolidación: `npm.cmd test` (42/42), `.\node_modules\.bin\playwright.cmd test` (72/72), `npm.cmd run build` correcto y recorrido de la compilación con `vite preview` sin errores de JavaScript. TOML analizado correctamente. Persiste el aviso conocido del módulo diferido de axe-core de 678 kB. Logs en `D:\project_bembos\evidencias-bembos-v4\archivo-local\consolidacion-*.log`. Alcance: Chromium automatizado; no certifica conformidad WCAG integral.

| ID | Corrección | Archivos |
|----|-----------|----------|
| CF-01 | El botón de pausa/reanudar (48 px, solo icono, con nombre accesible) está dentro del banner, abajo a la derecha. Debajo solo quedan los tres indicadores. | `src/pages/Home.jsx`, `src/index.css` |
| CF-02 | Filtro de categorías (`.category-filter`): en escritorio se distribuye en varias filas y en móvil se desplaza horizontalmente sin barra visible. En alto contraste muestra una barra fina. El contenedor es un bloque de contención (`position:relative`) para que los textos `sr-only` no ensanchen la página. | `src/pages/MenuPage.jsx`, `src/index.css` |
| CF-03 | Pestañas del panel de accesibilidad en una cuadrícula de columnas iguales, con contenido centrado; se apilan en pantallas estrechas. | `src/index.css` |
| CF-04 | Mapa: se eliminó `referrerPolicy="no-referrer"` en las teselas. Una tesela de prueba confirma la disponibilidad antes de pintar el mapa. Si falla, se muestra un aviso con «Reintentar mapa», no hay reintentos automáticos y el checkout continúa. MapTiler es opcional con `VITE_MAPTILER_API_KEY`. | `src/components/DeliveryMap.jsx`, `.env.example` |
| CF-05 | La página de categoría tiene un `h1`. Se retiró el `aria-label` de un `<p>` de precio y se añadió `role="group"` a contenedores etiquetados. Se añadió `scroll-padding-top` para el encabezado fijo. | `MenuPage.jsx`, `ProductCard.jsx`, `ProductBuilderPage.jsx`, `index.css` |
| CF-06 | «Exportar PDF» abre la impresión nativa con un reporte A4 vertical generado a partir de la última auditoría. «Descargar JSON» se conserva. | `src/components/AuditReport.jsx`, `AccessibilityPanel.jsx`, `index.css` |
| CF-07 | Se añadieron 10 regresiones y se ejecutaron las suites unitaria, de compilación y e2e. | `e2e/correcciones.spec.js` |

## Causa del 403 de OpenStreetMap

La política de uso de teselas de OSM exige que las aplicaciones web envíen un `Referer` válido y advierte que las solicitudes que lo eliminan pueden bloquearse sin aviso. En la Fase 04.2 las imágenes usaban `referrerPolicy="no-referrer"`. Además, el 403 llega como una imagen PNG con el texto «Access blocked», así que `onError` no se activaba y la imagen de error se mostraba como si fuera el mapa. Desde el navegador automatizado no se reprodujo el bloqueo, porque ambas políticas respondieron 200. La causa se atribuye a la combinación de la política publicada y el atributo eliminado.

## Auditoría de Categoría (axe-core 4.14.1)

Resultado: 43 reglas aprobadas, 0 infracciones y 2 pendientes de revisión manual. El JSON completo está en `f043-axe-categoria.json`.

- `color-contrast` (incomplete): axe no puede calcular el contraste sobre el degradado del fondo. Revisado manualmente: el punto más oscuro del fondo es #eef0f8. El texto #1d1d1f tiene un contraste de unos 14,8:1, la marca #1a0fd0 unos 10,8:1 y las insignias al menos 9:1. **No se considera infracción.**
- `target-size` (incomplete): un chip queda parcialmente cubierto por el encabezado fijo después de desplazar. Los chips miden 44 px; se mitigó con `scroll-padding-top`.
- `aria-prohibited-attr`: resuelto.

## Limitaciones

- El PDF depende del diálogo de impresión del navegador: el usuario elige «Guardar como PDF». El nombre sugerido procede del título del documento y algunos navegadores pueden ignorarlo.
- Solo se verificó en Chromium (Playwright y el navegador de escritorio). No se verificó en Firefox, Safari ni dispositivos físicos.
- La disponibilidad de las teselas depende del proveedor. El fallo controlado se comprobó simulando un 403.
- Cero infracciones automáticas no equivale a conformidad WCAG completa.
