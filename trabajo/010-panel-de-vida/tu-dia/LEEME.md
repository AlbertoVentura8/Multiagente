# Tu día

Propuesta de aspecto para el panel de vida: sin temática, sencilla, con el detalle al tocar. Todos los datos son inventados. No está montada en el panel real (`../web/`).

Se abre con doble clic en `index.html`.

## La idea

De un vistazo sabes cómo va el día; tocas y ves por qué.

- **La franja del día** es el único elemento propio. Lleva el color del cielo de cada hora, de ayer a mañana, con el sueño, los planes, la lluvia y los pagos encima. Al deslizarla cambian la hora, el tono de la página y las cifras de la lista.
- **Una lista de cinco filas**: agenda, sueño, pasos, dinero y gente. Cada una abre una hoja con su gráfica, que se recorre con el dedo.
- **Tres vistas**: Hoy, Semana y Año. El dinero ya no tiene pestaña propia.

## De dónde sale el estilo

Guías de Apple: [gráficas](https://developer.apple.com/design/human-interface-guidelines/charting-data), [materiales](https://developer.apple.com/design/human-interface-guidelines/materials), [hojas](https://developer.apple.com/design/human-interface-guidelines/sheets), [tipografía](https://developer.apple.com/design/human-interface-guidelines/typography) y [color](https://developer.apple.com/design/human-interface-guidelines/color). Las medidas para web vienen de [apple-design-skill](https://github.com/dickwu/apple-design-skill), un proyecto de terceros con licencia MIT, sin relación con Apple.

En iPhone usa la letra del sistema. En otros equipos, Inter (licencia OFL). Iconos: Phosphor (licencia MIT).

## Qué falta para montarla

- Leer los datos del servidor en lugar de `datos.js`.
- Decidir qué se ve cuando falta un dato: sin sueño ni pasos conectados quedan tres filas.
- Las frases de los detalles («tras el pádel duermes más») necesitan semanas de datos reales y un mínimo de casos antes de mostrarse.
