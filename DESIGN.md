---
name: REP — «La retransmisión»
description: Tu entrenamiento en antena: negro de producción plano, cifras tabulares gigantes, rojo de trabajo y azul de descanso solo como datos, y un único plato blanco por pantalla.
colors:
  production-black: "#0A0B0D"
  panel: "#131518"
  hairline: "#26282C"
  ink: "#F2F3F0"
  ink-dim: "#9BA1A6"
  work-red: "#E5484D"
  rest-blue: "#4C9AFF"
  plate-white: "#FFFFFF"
typography:
  plate:
    fontFamily: "Oswald (condensada); fallback: sans condensada del sistema"
    fontWeight: "500-700"
    transform: "uppercase"
    note: "placas de nombre: ejercicio, rutina, cabecera de pantalla y etiqueta de botón"
  data:
    fontFamily: "IBM Plex Mono; fallback: monospace del sistema"
    fontVariant: "tabular-nums"
    note: "TODA cifra de la app: pesos, repeticiones, RPE, tiempos, distancias, ritmo, rondas"
  label:
    fontFamily: "mismo stack mono"
    fontSize: "10-11"
    letterSpacing: "0.12-0.16em"
    transform: "uppercase"
    note: "rótulos de dato: ANTERIOR, RÉCORD, DESCANSO, EQUIPAMIENTO"
  countdown:
    fontFamily: "mismo stack mono"
    fontSize: ">=88 (pantalla de descanso)"
    fontWeight: "600"
    note: "el reloj de asalto: la cifra más grande de la app, siempre tabular"
rounded:
  default: "0"
  exception: "chips y placas pequeñas hasta 4px; nunca más"
spacing:
  touch-min: "48dp en Android / 44pt en iPhone — botones grandes de una mano, ley del pliego"
  gap-xs: "8"
  gap-sm: "12"
  gap-md: "16"
  gap-lg: "24"
shadows:
  none: "plano de producción: cero sombras, cero brillo, cero degradados; la separación la hacen los hairlines de 1px"
components:
  button-primary:
    backgroundColor: "{colors.plate-white}"
    textColor: "#0A0B0D"
    typography: "{typography.plate}"
    note: "EL único plato blanco pleno de la pantalla; su rareza es el punto"
  button-ghost:
    backgroundColor: "transparent"
    borderColor: "{colors.hairline}"
    textColor: "{colors.ink}"
    note: "acciones secundarias: steppers ±15s, duplicar, añadir serie"
  chip-type:
    backgroundColor: "transparent"
    borderColor: "{colors.hairline}"
    textColor: "{colors.ink-dim}"
    note: "FUERZA · CALISTENIA · CARDIO · MOVILIDAD · COMBATE — versalita mono, sin color"
  chip-data:
    backgroundColor: "transparent"
    borderColor: "{colors.hairline}"
    note: "celdas de dato a escala idéntica: ANTERIOR y RÉCORD comparten tamaño y materia; el valor del récord puede ir en work-red porque es un dato"
  set-row:
    note: "fila de serie: número + cifra mono + estado (hecho ✓ relleno tonal, en curso hairline vivo, pendiente atenuado)"
  rest-clock:
    note: "la FIRMA: cifra mono tabular >=88 en rest-blue con rótulo de contexto y steppers ±15s; domina la pantalla cuando el descanso corre"
  barcode-history:
    note: "el historial de un ejercicio como código de barras: una barra hairline por sesión pasada, la más reciente más alta"
  tab-bar:
    note: "pestañas inferiores Sesión · Rutinas · Historial · Ajustes; activa marcada en tinta sobre hairline superior"
platform:
  adaptive: "Material 3 en Android (48dp, edge-to-edge con insets, predictive back) y HIG en iPhone (44pt, safe areas, edge-swipe back vivo). Modo oscuro por defecto — no hay tema claro en el MVP."
---

# REP — «La retransmisión»

> Documento de dirección (Fase 0, 2026-12-05). El mundo nace del contrato de dirección del surface brief
> (`.impeccable/surfaces/app-tabs-sesion-tsx.md`); al cerrar cada fase, `impeccable document` lo
> re-documenta desde el mundo construido.

## El mundo

La app es la retransmisión de TU combate con el hierro: la pantalla de descanso es el reloj de asalto
que domina la sala, las cifras se leen desde el otro lado del gimnasio y el plano es negro de producción
— sin neón, sin brillo, sin tarjetas. El rojo es el trabajo (esfuerzo, récord) y el azul es el descanso,
y ninguno de los dos pinta nada que no sea un dato. Un único plato blanco por pantalla dice «esto es lo
siguiente»; todo lo demás se estructura con hairlines.

Leyes del mundo (Impeccable no puede romperlas; el pliego las fija):

1. **El plato blanco.** Un solo elemento de acción primaria por pantalla, el único bloque blanco pleno.
   Su rareza es el punto: marcar serie, siguiente serie, guardar.
2. **El color es un dato.** Rojo = trabajo/récord. Azul = descanso. Solo donde hay significado, con
   redundancia de forma (la cifra del récord es también la mayor, la del descanso la más grande).
   Jamás decoración, jamás acento de marca.
3. **Toda cifra es mono tabular.** Peso, reps, RPE, minutos, distancia, ritmo, rondas: siempre
   IBM Plex Mono tabular. Los números son el deporte; no bailan.
4. **Hairlines, no cajas.** 1px #26282C estructura paneles y listas. Nada de tarjetas redondeadas
   flotando sobre fondo.
5. **El silencio es la ley.** La app nunca interrumpe la música: avisa con háptica y notificación; el
   sonido del temporizador es opcional y apagado por defecto. (Fijada por el pliego; vive también en
   PRODUCT.md.)

## Estados

- Serie: hecha (✓ con relleno tonal), en curso (hairline vivo + tinta), pendiente (atenuada).
- Vacío: la pantalla sin rutinas ni sesiones enseña el mecanismo («Crea tu primera rutina»), nunca un
  agujero mudo.
- Error: hairline rojo + texto del problema en tinta; sin modales de por medio.
- Carga: nunca spinners sobre contenido; la app es offline-first y local — la espera es la excepción.

## Fuentes

Oswald (placas) e IBM Plex Mono (datos) viajan con la app como paquetes de fuente de Expo
(pendiente del permiso de Rafa — regla del pliego: ninguna dependencia sin preguntar). El fallback
documentado: la sans condensada y el monospace del sistema, con `font-variant-numeric: tabular-nums`
en RN via `fontFeatureSettings`.

## Icono y carga (fijado por el pliego, Fase 6)

Mancuerna 2D de perfil, plana, blanca/gris muy claro sobre negro puro #000000; se genera por código
(SVG + sharp) y no pertenece a este documento de estilo — pertenece al pliego.
