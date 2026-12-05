# Bembos v4.0

Prototipo académico del curso Interacción Hombre-Máquina. Usa React, Vite, Tailwind CSS y JavaScript. El carrito permite editar una configuración con la edición rápida (panel inferior en móvil, diálogo centrado en escritorio) y conserva el configurador completo. El asistente procesa órdenes de voz y texto mediante reglas locales y pide confirmación antes de añadir un pedido.

## Ejecutar y verificar

Ejecuta estos comandos desde la raíz del proyecto con Node.js y npm.

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd test
.\node_modules\.bin\playwright.cmd test
npm.cmd run build
npm.cmd run preview
```

La suite de interfaz necesita Chromium de Playwright. En un entorno nuevo, `npx.cmd playwright install chromium` instala ese navegador. La compilación genera `dist/`. Consulta el procedimiento de publicación estática y los casos de prueba en la [guía de entrega](docs/validacion-fase-04.md).

## Configuración de Netlify

`netlify.toml` configura Node.js 22, `npm run build`, publicación de `dist/` desde la raíz y retorno a `index.html` para rutas de la aplicación. Los archivos existentes se sirven directamente. La política `strict-origin-when-cross-origin` conserva el Referer requerido por OpenStreetMap. [Guía de Netlify para Vite](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/).

No se requieren variables: OpenStreetMap es el proveedor predeterminado. Solo para elegir MapTiler, configura `VITE_MAPTILER_API_KEY` en el entorno de compilación de Netlify y vuelve a compilar. La clave será pública en el JavaScript; restríngela por dominio en MapTiler. `.env.example` permanece vacío y los archivos de entorno locales quedan excluidos de Git. Esta configuración no publica ni conecta el repositorio a Netlify.

## Demostración

- Abre **Carrito → Editar** para cambiar un tamaño, ver el importe y guardar con la edición rápida. Dentro de ella, **Abrir edición completa por pasos** ofrece la ruta convencional.
- Para **T4**, en **Las Gardenias**, la Papa Grande del **Combo A lo pobre Black** está agotada. Elige Papa Mediana o cambia a **La Fontana** para conservar Papa Grande.
- Para **T5**, en La Fontana, compara las dos rutas con el **Combo A lo pobre Black** y el **Combo Queso Tocino Black**. Empieza con hamburguesa mediana, Papa Grande, Inca Kola Zero personal, una unidad y sin extras. Cambia únicamente a Papa Mediana.
- En **Asistente**, escribe o dicta «Quiero dos combos A lo pobre con hamburguesas medianas, papas grandes e Inca Kola Zero en ambos». En La Fontana, revisa el resumen y usa «Confirma». `Alt+A` abre Accesibilidad en escritorio.

Bembos v4.0 es un prototipo académico no oficial. Usa datos ficticios. La disponibilidad, los pedidos, el mapa de entrega y los pagos son demostrativos. El mapa centra la vista en el distrito elegido con teselas de OpenStreetMap y permite marcar el punto con clic, toque, arrastre o teclado; no geocodifica direcciones ni usa el GPS. Los QR de Yape y Plin son ilustrativos y no se pueden escanear. Si el proveedor de teselas no responde, el checkout continúa y el mapa ofrece «Reintentar mapa»; opcionalmente se puede usar MapTiler con `VITE_MAPTILER_API_KEY` (ver `.env.example`). Las mejoras de las fases 04.2 y 04.3 se describen en [docs/pulido-fase-04-2.md](docs/pulido-fase-04-2.md) y [docs/correcciones-fase-04-3.md](docs/correcciones-fase-04-3.md). El historial y las preferencias se guardan en el navegador. El checkout no crea cobros ni conserva datos de tarjeta.

La voz requiere un navegador compatible y permiso explícito de micrófono. En un entorno publicado, usa HTTPS. La interpretación del texto ocurre en la app y el reconocimiento de voz puede usar el servicio del navegador. La entrada escrita está disponible como alternativa. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
