# Fase 04.2 · Pulido visual y consolidación de la experiencia

Bembos v4.0 es un prototipo académico no oficial. Esta fase corrige detalles visuales y de organización detectados en la revisión humana posterior a la Fase 04.1. Conserva las correcciones de la Fase 04.1, las dos innovaciones (experiencia móvil avanzada y asistente multimodal) y el carácter simulado de pedidos y pagos.

## Estado de los requerimientos

| PF | Estado | Corrección aplicada |
| --- | --- | --- |
| PF-01 Desplazamiento de la edición rápida | Corregido y verificado | La barra de desplazamiento de los diálogos queda oculta con `scrollbar-width:none`, sin `overflow:hidden`. La rueda, el trackpad, el tacto, el teclado y los lectores de pantalla siguen desplazando el contenido. Las sombras de borde indican que hay más contenido. En alto contraste y con colores forzados se vuelve a mostrar la barra. |
| PF-02 Control de cantidad | Corregido y verificado | El campo numérico de `QuantityControl` oculta las flechas nativas y centra el valor. Conserva el rol de campo numérico, los botones de 48 × 48 px, los límites y la validación. El cambio vale para todos los usos del componente. |
| PF-03 Resumen de precios | Corregido y verificado | El resumen muestra el precio por unidad, el total anterior y el nuevo total, que es el importe destacado. La diferencia aparece como dato secundario y neutro: ni una subida es un error ni una bajada es un éxito. Los importes salen de `configurationDetails` y de la línea guardada. |
| PF-04 Presentación según dispositivo | Corregido y verificado | Hasta 760 px se mantiene la hoja inferior, con áreas seguras y ajuste al teclado virtual (`visualViewport`). Desde 761 px es un diálogo centrado con márgenes, un ancho máximo de 40 rem y una altura adaptable. Ambas presentaciones son el mismo componente, con el mismo foco, Escape y confirmación de descarte. |
| PF-05 Botones de edición | Corregido y verificado | Cancelar y Guardar cambios tienen el mismo alto (48 px), el mismo borde y dos columnas iguales; se apilan cuando no caben. Guardar cambios sigue siendo la acción principal. |
| PF-06 Tarjetas del carrito | Corregido y verificado | Cada línea tiene una zona informativa (imagen 1:1, nombre, configuración, modalidad, precio unitario y total) y una zona de acciones (cantidad, Editar y Eliminar). En anchos estrechos, Editar y Eliminar se muestran solo como iconos de 48 px con nombre accesible y tooltip. |
| PF-07 Unificar la edición | Corregido y verificado | La tarjeta solo tiene **Editar**, que abre la edición rápida. La edición completa se conserva como enlace secundario **Abrir edición completa por pasos** dentro de la edición rápida. Si hay cambios sin guardar, primero se pide confirmar el descarte. Se usa el icono de lápiz porque lucide-react no tiene una variante reconocible de lápiz con rayo. |
| PF-08 Acceso al asistente | Corregido y verificado | El botón de texto de los diálogos se reemplaza por un icono conversacional (`MessageSquareText`) de 48 × 48 px junto al cierre, con nombre accesible y tooltip «Escribir al asistente». Se inserta mediante un portal en la cabecera del diálogo. El motor de conversación no cambia. |
| PF-09 Scroll y acción final | Corregido y verificado | El carrito oculta la barra de desplazamiento y el botón final se llama **Completar compra**. |
| PF-10 Pie de página | Corregido y verificado | El pie comercial se oculta por debajo de 1024 px. Sus accesos esenciales (Sobre este prototipo, Declaración de accesibilidad, Datos personales, Términos y Libro de Reclamaciones) pasan a **Cuenta → Ayuda e información**. |
| PF-11 Espaciado del personalizador | Corregido y verificado | Se redujo el espacio entre el título, el local de retiro y el configurador. En escritorio, la etiqueta y el selector de local comparten fila. |
| PF-12 Favoritos | Corregido y verificado | Sin seleccionar, el botón tiene fondo neutro, un corazón oscuro y un contorno visible. Seleccionado, el corazón se rellena de rojo y el contorno es rojo sobre fondo blanco. Se corrigió `AppIcon`, que no pasaba `fill`, por lo que el corazón nunca se rellenaba. Se mantienen `aria-pressed` y los nombres «Agregar a favoritos» y «Quitar de favoritos». |
| PF-13 Dirección y distrito | Corregido y verificado | Se reprodujo el fallo: los botones concatenaban distritos y producían «Los Olivos, Miraflores». Se eliminaron los botones y se separaron dirección, distrito (selector), referencia y coordenadas. Cambiar de distrito nunca modifica la dirección. El texto del resumen se compone sin reescribir el campo. |
| PF-14 Mapa interactivo | Corregido y verificado | Mapa propio de teselas de OpenStreetMap, sin dependencias nuevas. Detalle en la sección «Funcionamiento real del mapa». |
| PF-15 Mensajes de simulación | Corregido y verificado | Se eliminaron las menciones repetidas de catálogo, personalizador, edición rápida, carrito, entrega y checkout previo al pago. Se conservan los avisos en el pago, el seguimiento, el inicio de sesión y «Sobre este prototipo». |
| PF-16 Resumen de compra | Corregido y verificado | La imagen es cuadrada de 4,5 rem, con `object-fit:cover`, borde y centrado vertical. |
| PF-17 QR de Yape y Plin | Corregido y verificado | Se retiró el número 999 888 777 y el botón para copiarlo. Detalle en la sección «Códigos QR». |
| PF-18 Carrusel y categorías | Corregido y verificado | Sin flechas ni botón grande. Quedan tres indicadores (con flechas del teclado entre ellos) y un icono de pausa o reproducción de 48 px. Se mantienen la rotación de 15 s, la pausa al enfocar o señalar y el movimiento reducido. Las categorías son una cuadrícula en tablet y escritorio. En móvil se desplazan en horizontal sin barra, mostrando la siguiente tarjeta; con ratón en ventanas estrechas aparecen flechas discretas. |
| PF-19 Menú compacto | Corregido y verificado | Más separación del logo, sin borde permanente, 44 px de alto e icono con la etiqueta «Menú». Estado expandido en blanco y contraste conservado al pasar el puntero. |
| PF-20 Panel de accesibilidad | Corregido y verificado | Hablar y Escribir al asistente comparten fila y se apilan si no caben. Hay dos pestañas: Visualización y Lectura en voz alta. La ayuda del asistente pasa a una sección de Lectura en voz alta. La auditoría tiene encabezado alineado, resumen, página, fecha, criterios y descarga JSON. La fuente de alta legibilidad ahora es perceptible. |
| PF-21 Precios del catálogo | Corregido y verificado | El precio anterior y el actual se centran verticalmente con el botón Agregar. En tarjetas estrechas se apilan. Se mantienen las cuatro columnas a 1440 px. |
| PF-22 Verificación final | Parcial | La verificación automatizada está completa. La revisión con lectores de pantalla y dispositivos físicos sigue pendiente. |

## Mejoras visuales adicionales

- La cabecera mostraba «Delivery:» vacío al elegir delivery sin dirección. Ahora indica «dirección por completar».
- El botón del menú compacto perdía contraste al pasar el puntero mientras estaba abierto (blanco sobre azul claro). Se fijó el estado expandido.
- Los enlaces de acción del checkout tienen un área mínima de 44 px.
- El botón de cierre de los diálogos pasa de 44 a 48 px, igual que el nuevo icono del asistente.

## Funcionamiento real del mapa

- `DeliveryMap` dibuja teselas de `tile.openstreetmap.org` con proyección Web Mercator y muestra la atribución «© OpenStreetMap».
- La vista siempre se centra en el distrito elegido. Los centros de distrito son aproximados y están en `src/data/districts.js`.
- Las teselas solicitadas dependen solo del distrito y del zoom (13 a 17). El punto marcado y la dirección escrita no se envían a ningún servicio.
- El punto se marca con clic o toque, arrastrando el pin o con las flechas del teclado sobre el pin (Mayúsculas para pasos largos). Hay botones para acercar y alejar.
- Si el pin queda fuera de la vista, un aviso sugiere alejar el mapa.
- Sin conexión, o si las teselas no cargan, se muestra un fondo local y se puede seguir marcando el punto.
- Se retiraron las cuatro flechas permanentes, el enlace «Abrir mapa» y el iframe de OpenStreetMap.
- No hay geocodificación ni búsqueda de direcciones, ni acceso al GPS. «Usar ubicación de ejemplo» rellena una dirección de prueba en Miraflores.
- Una búsqueda real de direcciones requeriría un servicio de geocodificación con licencia y políticas de uso propias (por ejemplo, Nominatim exige límites y no admite uso masivo). Queda fuera del alcance.

## Códigos QR

`WalletQr` dibuja en SVG un patrón estático con forma de QR, con el color de Yape o de Plin. No codifica datos: no es escaneable ni contiene números, cuentas, enlaces ni solicitudes de pago. Se identifica como «QR ilustrativo · no escaneable» y su nombre accesible dice lo mismo. No se añadió ninguna biblioteca. El aviso de pago demostrativo y el código de aprobación de 6 dígitos se conservan.

## Conservación de las rutas de T5

- **Ruta rápida:** Carrito → **Editar** → cambiar Papa Mediana → **Guardar cambios**.
- **Ruta convencional:** Carrito → **Editar** → **Abrir edición completa por pasos** → configurador por pasos → **Guardar cambios**.

Ambas parten del mismo botón y del mismo estado del carrito, así que la comparación se hace en condiciones equivalentes. La ruta convencional añade un paso de acceso, que debe constar al analizar los tiempos. Ninguna ruta se presenta como más eficiente mientras no haya resultados con participantes.

## Resultados de pruebas

- `npm.cmd test`: 42/42 (40 anteriores y 2 nuevas de distritos).
- `npm.cmd run build`: correcto. Se mantiene el aviso conocido del bloque diferido de axe-core (678 kB).
- Playwright: 57/57 en desarrollo (45 anteriores y 12 nuevas en `e2e/pulido.spec.js`).
- Pruebas adaptadas por cambios legítimos de interfaz, sin cambiar su propósito:
  - acceso a edición rápida y completa mediante **Editar**;
  - campos Dirección y Distrito;
  - mapa por clic, toque y teclado en lugar de flechas;
  - carrusel sin flechas;
  - nuevo texto del resumen de auditoría.
- Matriz de reflujo y áreas táctiles: 7 anchos × 4 tamaños de texto × 13 estados = 364 combinaciones.
  - Primera ejecución: 6 desbordamientos en Envío y Yape a 320–430 px con texto al 150–200 %. Causa: `fieldset` con `min-width` mínimo de contenido y fila de tiempo estimado sin ajuste.
  - Tras corregirlo: 0 incidencias.
- axe-core (WCAG 2.0/2.1 A y AA): 78 estados (390 y 1440 px; 100 % y 200 %; alto contraste).
  - Primera ejecución: `dlitem` en el resumen de precios, porque `role="status"` estaba sobre el `<dl>`. Se movió a un contenedor.
  - Tras corregirlo: 0 infracciones en la edición rápida y en el resto de estados. Quedan de 1 a 3 elementos de revisión manual por estado.

## Decisiones de diseño

- Se usaron los puntos de ruptura existentes: 760 px para móvil y 1024 px para el pie. Los ajustes internos se hicieron con consultas de contenedor, para que respondan al texto ampliado.
- Ningún mecanismo de accesibilidad se eliminó por estética. Las barras ocultas reaparecen en alto contraste y con colores forzados.
- La fuente de alta legibilidad usa Atkinson Hyperlegible, que ya se cargaba desde Google Fonts, y Verdana o Arial si no está disponible. Además fija el peso en 700 y añade un ligero espaciado, para que el cambio se note frente a Montserrat. No se descargaron archivos de fuentes.
- El reporte de auditoría solo exporta reglas, selectores, cantidades, página, fecha y criterios. No incluye HTML ni valores de formularios.

## Limitaciones pendientes

- No se revisó con NVDA, VoiceOver ni TalkBack, ni en dispositivos Android o iPhone físicos, ni en WebKit.
- El zoom real del navegador se emuló con el ancho de ventana equivalente.
- Los centros de distrito son aproximados y no hay geocodificación de direcciones.
- La fuente Atkinson Hyperlegible depende de Google Fonts en tiempo de ejecución. Sin conexión se usa Verdana o Arial.
- Que axe-core no detecte infracciones no equivale a conformidad WCAG completa. Los elementos marcados como «revisión manual» siguen pendientes.

## Evidencias

- Capturas antes y después: `D:\project_bembos\evidencias-bembos-v4\fase-04-2\antes` y `...\despues`.
- Matrices y resultados de axe: `D:\project_bembos\evidencias-bembos-v4\fase-04-2\f042-matrix.json` y `f042-axe.json`. Hay copias de trabajo en `.playwright-mcp/`, excluidas del control de versiones.
