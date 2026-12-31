# Panel de vida en una Raspberry Pi

El iPhone manda cada pago a la Raspberry según ocurre. Ella lo guarda en un archivo de texto, contesta con lo que llevas hoy y sirve el panel al móvil. Los datos se quedan en casa.

Hacia fuera solo pide dos cosas, y solo si las activas: tu calendario (a Google o a quien lo tenga) y el tiempo (a Open-Meteo, con las coordenadas de tu ciudad: temperatura y lluvia por horas, viento, sol, aire y polen).

## Qué hace falta

- Una Raspberry Pi con Raspberry Pi OS de 2023 o posterior (Bookworm o Trixie), conectada a internet y siempre encendida. Los modelos Pi 1 y Pi Zero, sin el 2, no están comprobados.
- Su alimentación. Las Pi 4 y 5 usan USB-C. La 3 y las anteriores, micro USB: Raspberry [recomienda 5 V y 2,5 A](https://www.raspberrypi.com/documentation/computers/getting-started.html). Un puerto USB del ordenador se queda corto.
- Un iPhone con Apple Pay y la app Atajos.
- Una cuenta de Tailscale. El [plan personal](https://tailscale.com/pricing) cuesta 0 € y es solo para uso no comercial. Es una red privada entre tus aparatos: evita abrir puertos en el router y da la dirección con candado que pide el iPhone.

## 1. Copiar el panel a la Raspberry

```bash
git clone --depth 1 -b claude/cool-goodall-m54sc9 https://github.com/AlbertoVentura8/Multiagente.git
```

## 2. Instalarlo

```bash
Multiagente/trabajo/010-panel-de-vida/instalar.sh
```

Al terminar enseña **tu clave**. Guárdala en el gestor de contraseñas. Para verla otra vez:

```bash
cat ~/panel-de-vida/datos/clave
```

## 3. Llevarlo al iPhone

Instala Tailscale en la Raspberry con las [instrucciones oficiales](https://tailscale.com/docs/install/linux) y en el iPhone desde la App Store, con la misma cuenta. Después, en la Raspberry:

```bash
sudo tailscale serve --bg 8420
```

La primera vez da un enlace para activar HTTPS en tu cuenta. Al acabar muestra una dirección que termina en `.ts.net`. Solo la ven tus aparatos.

En el iPhone, abre esa dirección en Safari, escribe la clave y elige **Compartir**, **Añadir a pantalla de inicio**. En los ajustes de Tailscale del iPhone, activa la conexión automática (VPN On Demand) para que esté siempre conectado.

Usa Tailscale 1.98.9 o posterior: las versiones anteriores tienen un [fallo de seguridad en esta función](https://tailscale.com/security-bulletins).

No uses `tailscale funnel`: eso sí lo abriría a todo internet.

El nombre de la Raspberry queda en un registro público de certificados, como el de cualquier web con candado. No le pongas tu nombre ni tu dirección.

## 4. Que el iPhone apunte solo

En el panel, toca la rueda de arriba a la derecha (Conexiones) y baja a **Lo que hace el iPhone**. Empieza por «Cada pago con Apple Pay» y paga un café. Debe salir un aviso como «1,40 €, Cafetería. Hoy llevas 1,40 €».

Para probar sin iPhone, desde la Raspberry:

```bash
curl -H "Clave: $(cat ~/panel-de-vida/datos/clave)" --data "0,01 € | Prueba" http://127.0.0.1:8420/diario
```

Eso apunta un céntimo de verdad. Para quitarlo, borra su línea en `~/panel-de-vida/datos/diario.txt` y reinicia con `sudo systemctl restart panel-de-vida`.

## Mientras tanto, en tu ordenador

El mismo programa funciona sin la Raspberry. Solo recibe pagos con el ordenador encendido y sin suspender. Los que ocurran entretanto se quedan en el `diario.txt` del iPhone y entran con el siguiente pago.

1. Instala [Node](https://nodejs.org), la versión LTS.
2. Descarga [el código en un zip](https://github.com/AlbertoVentura8/Multiagente/archive/refs/heads/claude/cool-goodall-m54sc9.zip) y descomprímelo. El panel está dentro, en `trabajo/010-panel-de-vida`.
3. En Windows, haz doble clic en `arrancar.cmd`. En Mac o Linux, abre una terminal en esa carpeta y ejecuta `node arrancar.mjs`.

Se abre el panel en el navegador y la terminal enseña tu clave. Después te va diciendo qué falta para conectar el iPhone. Deja esa ventana abierta.

Los datos quedan en la carpeta `panel-de-vida` de tu usuario. Para actualizar el programa, descarga otro zip y repite el paso 3: la versión nueva releva a la que esté abierta y las páginas abiertas se recargan solas. Si la que tienes es de antes del 31 de diciembre de 2026, cierra tú su ventana negra y, en el iPhone, cierra el panel del todo y vuelve a abrirlo.

El ordenador puede estar apagado al pagar: el iPhone guarda cada pago en `diario.txt`, en tu iCloud, y el panel lo recoge cada minuto con iCloud para Windows. Los pasos están en Conexiones, «Que no se pierda nada con el ordenador apagado».

Cuando la Raspberry esté lista, instala allí el panel, copia el contenido de tu carpeta `panel-de-vida/datos` a `~/panel-de-vida/datos` y reinicia con `sudo systemctl restart panel-de-vida`. La clave es la misma. Solo cambia la dirección en los atajos del iPhone.

## Qué ve y qué no

| | Llega solo | Con qué |
|---|---|---|
| Pagos con el iPhone en tiendas | Sí, al momento | Automatización de Apple Pay |
| Bizum, recibos y compras por internet | Sí, si la app del banco avisa y tienes iOS 27. Una automatización por banco | Automatización de notificaciones |
| Agenda | Sí. Con el panel abierto se mira cada minuto; al abrirlo, en el acto; cerrado, cada cinco | Dirección secreta del calendario |
| Pasos y sueño | Sí, cada vez que abres una app que elijas. Lo que andes después de la última vez no se cuenta | Automatización de Salud |
| Lo que se escape de lo anterior | No: hay que traer un extracto de vez en cuando | Conexiones, Elegir archivos |

Cuando traes el extracto, cada pago del iPhone se casa con el suyo del banco y cuenta una sola vez.

## Cuánto tarda un cambio del calendario

El panel baja el calendario cada minuto mientras lo tienes delante. Si no ha cambiado nada, no hace más trabajo. Lo que no depende de él es lo que tarde Google, o quien lo tenga, en poner el cambio en esa dirección: no hay un plazo oficial que hayamos encontrado. Por eso se mide: cada vez que llega un cambio, Agenda y Conexiones dicen cuántos minutos tardó.

Si falla una lectura, se queda lo último bueno y se vuelve a intentar cada vez más despacio, hasta un cuarto de hora. Solo se avisa del fallo a la tercera.

## Qué se puede tocar

Todo lo que lleva una flecha se abre, y también lo que hay dentro: del año a un mes, del mes a un día, del día a un pago, del pago a su sitio. La flecha de arriba, o deslizar desde el borde izquierdo, vuelve un paso atrás. La lupa busca planes, sitios, personas, importes y fechas («15 de agosto», «31,45»).

- **La franja del cielo:** tocar un plan, un pago o el sueño abre su detalle. Tocar el cielo vacío lleva la aguja a esa hora.
- **Las gráficas:** el primer toque enseña el valor y el segundo abre ese día o ese mes.
- **Un plan** enseña el lugar, las notas y la videollamada, si tu calendario los manda. Se guardan en `calendario.json`, en la misma carpeta que lo demás. Tocar el lugar lo abre en Mapas: solo entonces sale de casa.
- «Lo que pagaste» en un plan es lo pagado mientras duraba o en la hora siguiente. Es una coincidencia de horas, no algo que diga el banco.

## El saldo en teoría

Sale en Hoy, al lado de lo gastado. Es el último saldo que dijo cada banco más lo que ha pasado después. Sale del extracto, si trae columna de saldo, o de lo que escribas una vez en Dinero, «Saldo», «Escribir o corregir un saldo». No cuenta fondos ni acciones. Una nómina o un recibo posteriores al último extracto faltan hasta que traigas el siguiente, salvo que el banco avise al iPhone.

Los extractos subidos antes de esta versión no guardaron el saldo: hay que elegir otra vez los mismos archivos. No se duplica nada.

## Cuidados

- **Copias.** Hay una diaria en `~/panel-de-vida/datos/copias`, pero está en la misma tarjeta SD. Descarga una de vez en cuando desde Conexiones y guárdala fuera.
- **Quién puede leerlo.** Los archivos están sin cifrar. Quien tenga la Raspberry o la tarjeta en la mano puede leerlos.
- **Actualizar.** `git pull` en la copia y otra vez `instalar.sh`. Los datos no se tocan.
- **Ver si falla.** `journalctl -u panel-de-vida -n 30`
- **Quitarlo.** `sudo systemctl disable --now panel-de-vida`, `sudo rm /etc/systemd/system/panel-de-vida.service` y `sudo tailscale serve reset`. Tus datos siguen en `~/panel-de-vida` hasta que borres esa carpeta.

## Para quien toque el código

`web/` es la misma página que se ve como artefacto en Claude. Con la Raspberry, o con un ordenador, el servidor le pone `data-casa` y entonces lee y escribe en él; sin servidor, guarda en el navegador.

- `web/motor.js`: extractos, categorías, gastos fijos, semanas y calendario.
- El extracto consolidado de Revolut (CSV) trae muchas tablas: solo se usan las de movimientos y se comprueba el saldo línea a línea. Los traspasos con el nombre del titular se apartan y se pregunta antes de guardar.
- Los Bizum que recibes y las devoluciones se restan del gasto, no cuentan como ingreso. Cada uno se resta del pago reciente en el que cabe; el banco no dice cuál era. En `gastos.csv`, `importe` es lo que se movió e `importe_neto`, lo que cuenta.
- `web/extracto-pdf.js`: el extracto en PDF de Trade Republic, comprobado contra el saldo de cada fila.
- `web/vida.js`: lectura del diario, casar iPhone y banco, ritmo del mes, patrones, ciclos, sol y luna.
- `web/almanaque.js`: santos, cambios de hora y festivos nacionales ([artículo 45 del Real Decreto 2001/1983](https://www.boe.es/eli/es/rd/1983/07/28/2001/con)). Los días de santo que no se pudieron confirmar no están.
- `web/hoy.js`: la frase del día. Cada candidata tiene un peso; gana la mayor.
- `web/fondo.js`: lo que hay detrás de cada cosa (una cita, un pago, un sitio, un mes, una persona) y la búsqueda. Solo cálculos.
- `web/detalle.js`: cómo se enseña cada una de esas fichas.
- `web/piezas.js`: iconos, el cielo de cada hora, la franja y las gráficas. No sabe de dónde salen los datos.
- `web/app.js`: las tres vistas (Hoy, Semana, Año), las hojas de detalle y Conexiones.
- `web/demo.js`: datos inventados para el ejemplo.
- `servidor.mjs`: recibe, guarda y sirve. Sin dependencias.
- `arrancar.mjs`: lo mismo en un ordenador, con guía para conectar el iPhone.

```bash
TZ=Europe/Madrid node --test pruebas/*.test.*js
```

`web/ical.js` es [ical.js](https://github.com/kewisch/ical.js) (MPL 2.0), `web/xlsx.js` es [SheetJS CE](https://sheetjs.com) (Apache 2.0), `web/pdf.js` y `web/pdf-lector.js` son [PDF.js](https://github.com/mozilla/pdf.js) (Apache 2.0) la letra Inter tiene licencia OFL y los iconos son [Phosphor](https://phosphoricons.com) (MIT); las dos licencias están en `web/letras/LICENCIA.txt`. En iPhone y Mac se usa la letra del sistema. El tiempo es de [Open-Meteo](https://open-meteo.com) (CC BY 4.0).
