---
version: 1
slug: "app-tabs-sesion-tsx"
primary_target: "app/(tabs)/sesion.tsx"
related_targets: ["app/(tabs)/rutinas.tsx","app/(tabs)/historial.tsx","app/(tabs)/ajustes.tsx","app/_layout.tsx"]
---

# Surface brief · Sesión activa + shell de pestañas (app/(tabs)/sesion.tsx)

## Scope & mode
Primera superficie de REP: la pantalla de sesión activa y el shell de pestañas (Sesión · Rutinas · Historial · Ajustes) que funda el mundo visual de TODA la app. Modo: Operate. La Fase 1 la construye (estructura, navegación y tema) con datos de muestra; la lógica real llega en las fases 2-4.

## Audience / job
Rafa entrenando (fuerza, calistenia, cardio, movilidad, combate) con la música sonando y el móvil en una mano: entre series marca lo hecho, lee su última sesión y su récord, arranca el descanso y vuelve a la siguiente serie. Todo con el pulgar, con sudor y con prisas.

## Direction contract
THESIS: Tu entrenamiento en antena — la sesión se lee como los gráficos de una retransmisión de combate: el descanso es EL reloj de asalto que domina la pantalla, las cifras son tabulares gigantes y el plano es negro de producción sin neón. Rechaza el rastreador de fitness genérico: oscuro suave con acento neón, anillos de progreso, tarjetas redondeadas y rachas.

OWN-WORLD: Negro de producción #0A0B0D con paneles planos #131518 y hairlines de 1px #26282C que estructuran (nada de tarjetas encajonadas); tinta #F2F3F0 y atenuado #9BA1A6; rojo de trabajo #E5484D y azul de descanso #4C9AFF SOLO como dato con significado (esfuerzo/récord y descanso), jamás decoración; Oswald condensada en versalitas para placas de nombre y IBM Plex Mono tabular para TODA cifra y rótulo de dato (mono versalita 10-11px con tracking); un solo plato blanco pleno por pantalla = la acción primaria; radio ≤4px, cero brillo, cero sombras. Raises tomados de los retadores caídos: del horario, el plato invertido único por pantalla; del catálogo de personajes, la anatomía fija de ficha (placa + línea de dato + marca de estado, siempre igual); del folio botánico, la comparación a escala fija (última sesión y récord al mismo tamaño); del anuario, los rótulos mono versalita con tracking y los hairlines en vez de cajas; del mapa del zoo, el elemento activo domina la pantalla; de las datamáticas, el historial como código de barras de barras hairline.

STORY: Quien entrena lee «Press de banca — anterior 57,5 kg × 8, récord 62,5 kg × 5» a la misma escala sin buscarlo, marca la serie con un toque y la pantalla se convierte en la esquina azul: 01:23 gigante, ±15 s a un toque y «Siguiente serie» como el único bloque blanco. Terminada la ronda, la barra de código del ejercicio crece una barra. La app jamás suena por defecto: avisa con háptica y notificación, y la música sigue sonando.

FIRST VIEWPORT (móvil 390x844; boceto elegido: .impeccable/mocks/decision/assigned.html — composición de referencia de la construcción): cabecera con placa «REP — TREN SUPERIOR — A» (Oswald versalitas) y «VIE 5 DIC» (mono); placa de ejercicio «Press de banca» con chip FUERZA y equipamiento «Barra»; DOS celdas de dato a escala idéntica: «ANTERIOR 57,5 KG × 8» y «RÉCORD 62,5 KG × 5» (el valor del récord en rojo #E5484D); filas de series S1 ✓ / S2 ✓ / S3 EN CURSO / S4 — con cifras mono y estados hechos/en curso/pendiente; bajo el ejercicio, la tira código de barras de 8 sesiones pasadas; FIRMA al marcar una serie: el reloj de descanso toma la pantalla — «01:23» mono tabular ≥88px en #4C9AFF, rótulo «DESCANSO — TRAS SERIE 2 DE 4», steppers «−15 S» / «+15 S» en placas con borde hairline, y la acción primaria «SIGUIENTE SERIE» como el ÚNICO plato blanco pleno (texto negro) dentro del alcance del pulgar; barra inferior de pestañas Sesión · Rutinas · Historial · Ajustes con la activa marcada, targets ≥48dp.

FORM: Candidato propio nº 3 de mi lista ordenada («La retransmisión»), asignado por el dado y elegido por Rafa el 2026-12-05 contra «La pizarra» (pick) y el estándar de categoría. seed:da68b27c1f7b3795

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
Fuentes Oswald e IBM Plex Mono: en Expo exigen paquetes de fuente (@expo-google-fonts) — pendiente del permiso de Rafa antes de instalar nada (regla del pliego). Unidades: kg por defecto hasta que exista Ajustes. El resto de pantallas (rutinas, historial, ajustes, biblioteca, sesión de combate/cardio con sus propios campos) hereda este mundo en sus fases; los tipos de ejercicio deciden los campos, no la piel.
