---
name: ronda
description: Ejecuta una ronda de trabajo del estudio. Lee las decisiones del CEO en el tablero, avanza las ideas aprobadas, busca nuevas si hay hueco y actualiza el tablero. Úsala cuando se pida una ronda o la lance una tarea programada.
---

# Ronda

Datos del tablero en `tablero/config.json` (`slug`). Se leen y escriben con `db_get`, `db_list` y `db_write` del servidor `claude-artifacts` (cárgalas con ToolSearch si hace falta). Si no están disponibles, para y dilo. No escribas los resultados en otro sitio.

Toda escritura sobre un documento existente lleva el `ifVersion` de la última lectura. Si se rechaza, vuelve a leer: el CEO puede haber cambiado de opinión.

## 1. Leer

`empresa/tesis`, `empresa/estado`, y las colecciones `ideas` y `decisiones` enteras (sigue `nextCursor`).

## 2. Procesar decisiones

Primero, las que tengan `procesada: false`, de más antigua a más nueva. En `decisiones/<idea>-r<ronda>`:

| accion | Qué haces |
|---|---|
| `aprobar` | Pasa a la fase siguiente: `propuesta` → `validacion` → `prototipo` → `lanzamiento` → `en-marcha`. Encarga al `constructor` el material |
| `cambiar` | Misma fase. Rehaz según `comentario` |
| `descartar` | Fase `descartada`, `descarte` = motivo del CEO, `descartadaPor: "ceo"` |
| `rescatar` | Vuelve a `propuesta`, respondiendo en `critica` a por qué se descartó |
| `encargo` | Idea propuesta por el CEO en `comentario`. Pasa por investigador y crítico como cualquier otra, sin trato de favor |

`opcion` indica la dirección visual elegida. Termina el trabajo antes de escribir. En un mismo `db_write`: actualiza la idea (con `ronda` + 1) y marca la decisión `procesada: true`.

**De `validacion` a `prototipo` hace falta una señal real de mercado** (entrevistas, reservas, pagos, uso repetido de la demo o peticiones de contacto) en el comentario del CEO. Si aprueba sin ella, prepara el prototipo igualmente si insiste en el comentario; si no, deja la idea en su fase y pídesela en `pide`.

## 3. Ideas nuevas, solo si hay hueco

- Si 3 o más ideas esperan decisión, **no generes ninguna**. El cuello de botella es la decisión, no las ideas.
- La tesis manda. Una candidata tiene que aprovechar la ventaja del CEO, caber en su dinero y sus horas, y tener un camino creíble a su meta. Un campo vacío no es un límite: no lo rellenes con suposiciones para descartar ideas (el país del CEO, por ejemplo, no es su mercado). Di qué falta y pregúntalo.
- Si hay hueco, `investigador` propone hasta 5 candidatas y `critico` las filtra. Al tablero llegan 2 como máximo. Que no llegue ninguna es un resultado válido.
- Antes de proponer una idea basada en una norma, comprueba si la propia norma prevé una herramienta oficial gratuita.
- Aprende de los descartes: no repitas el patrón que el CEO ya ha rechazado.
- Guarda también las descartadas con interés, con su motivo, para no repetirlas.

## 4. Cerrar

- Actualiza `empresa/estado`: `{ronda, fecha: <ms>, resumen}`. Resumen de una o dos frases: qué cambió y qué se espera del CEO.
- Haz commit y push de `trabajo/` si cambió.
- Responde al CEO con lo que tiene que decidir. Si no hay nada, dilo en una línea.

## Forma de una idea (`ideas/<NNN-nombre>`)

```json
{
  "titulo": "frase llana", "etapa": "propuesta", "ronda": 1, "orden": 1,
  "pide": "la decisión concreta que se pide al CEO",
  "resumen": "qué es, en una o dos frases",
  "cliente": "quién paga", "hoy": "cómo lo resuelve ahora",
  "evidencia": [{"dato": "", "fuente": "", "url": "https://", "fuerza": "fuerte|media|debil"}],
  "critica": "la objeción más fuerte",
  "falta": "lo que no sabemos",
  "prueba": "experimento más barato, con umbral de abandono",
  "coste": "tiempo y dinero del CEO en la fase siguiente",
  "opciones": [{"id": "a", "titulo": "", "descripcion": "", "colores": ["#112233"], "url": "https://"}],
  "enlaces": [{"titulo": "", "url": "https://"}],
  "descarte": "", "descartadaPor": "equipo"
}
```

`opciones`, `enlaces`, `descarte` y `descartadaPor` son opcionales.
