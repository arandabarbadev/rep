# REP — Pliego fundacional (2026-12-05)

> Documento fuente de verdad del producto, redactado por el autor (Rafa) antes de la Fase 0.
> Ninguna función o dependencia fuera de este pliego se añade sin preguntarle.

Actúa como desarrollador senior de apps móviles. Vamos a construir desde cero una app de registro de entrenamiento llamada REP. Es una copia de la app original SYMMETRY: no copies diseño, textos, iconos ni identidad visual de ninguna app existente.

## Stack
- React Native con Expo (TypeScript), Expo Router
- expo-sqlite como fuente de verdad local (offline-first)
- Zustand para el estado
- expo-haptics, expo-audio y expo-notifications (aviso del temporizador con la app en segundo plano)
- Firebase (Auth + Firestore) solo en la fase 7
- Antes de usar cualquier API de Expo o Firebase, verifica su uso en la documentación oficial actual. No uses APIs de memoria.

## Problema clave: nunca interrumpir la música de fondo
- La app NUNCA debe pausar Spotify ni otro audio de fondo.
- iOS: sesión de audio con modo de mezcla (mixWithOthers).
- Android: no pedir foco de audio, o pedirlo en modo "duck".
- Aviso principal del temporizador: vibración háptica y notificación local. Sonido solo si el usuario lo activa en ajustes.
- Esto se prueba en un móvil real con Spotify sonando. Cuando llegues al temporizador, dime cómo probarlo.

## Modelo de datos (decidirlo bien desde el inicio)
- Cada entidad usa id UUID, createdAt, updatedAt y deletedAt (borrado lógico), para poder sincronizar después.
- Ejercicio: nombre, tipo (fuerza | calistenia | cardio | movilidad | combate), grupo muscular, equipamiento, origen (biblioteca | propio).
- El tipo de ejercicio decide qué se registra:
  - fuerza / calistenia: peso, repeticiones, RPE opcional
  - cardio: duración, distancia opcional, ritmo calculado
  - combate: rondas, duración de ronda, descanso entre rondas
  - movilidad: duración
- Rutina: ejercicios en orden, con objetivo por ejercicio.
- Sesión: fecha, duración, notas y sus registros por ejercicio.

## Biblioteca de ejercicios
- Cargar desde un JSON local basado en el dataset abierto free-exercise-db (GitHub). Verifica su licencia y muéstrala en la app, en Ajustes > Acerca de.
- Mapea sus categorías a mis tipos. Añade además una lista propia de ejercicios de combate (golpeo al saco, sombra, sparring, cuerda, trabajo de pads) y de cardio general (correr, bici, remo, elíptica, caminata inclinada, HIIT), porque el dataset cubre poco de eso.
- Buscador y filtros por tipo, grupo muscular y equipamiento.
- El usuario puede crear ejercicios propios y elegir su tipo de registro.

## Funciones del MVP
1. Rutinas: crear, editar, duplicar y borrar.
2. Sesión activa: registrar según el tipo de ejercicio. Marcar una serie como hecha inicia el descanso automáticamente.
3. Temporizador de descanso: configurable por ejercicio, +15s / -15s, funciona en segundo plano.
4. Historial: lista de sesiones y detalle.
5. Ajustes: sonido del temporizador, unidades (kg/lb), exportar historial a CSV.

## Mejoras sobre una app de registro típica
- En cada ejercicio, mostrar visible el resultado de la última sesión y el mejor récord.
- Sugerencia de progresión: si se completaron todas las repeticiones objetivo, sugerir subir peso.
- Registro rápido: valores prellenados con la sesión anterior, teclado numérico propio, botones +/- para peso.
- Notas por ejercicio y por sesión.
- Modo oscuro por defecto, botones grandes, pensada para usar con una sola mano.

## Autenticación y sincronización (solo fase 7)
- Firebase Auth con email y contraseña. El login es OPCIONAL: la app funciona completa sin cuenta.
- Google Sign-In queda como mejora posterior, porque exige build de desarrollo nativa. No lo hagas salvo que yo lo pida.
- SQLite sigue siendo la fuente de verdad. Nunca bloquear la UI esperando a Firebase.
- Con sesión iniciada, sincronizar en segundo plano: una sola escritura a Firestore por sesión terminada (no una por serie), con cola de reintentos si no hay red.
- Conflictos: gana el updatedAt más reciente.
- Reglas de Firestore: cada usuario solo accede a /users/{uid}/.
- Guarda la configuración de Firebase en variables de entorno, nunca en el código ni en el repositorio.

## Diseño (dirigido por la skill Impeccable)
- El diseño lo dirige la skill Impeccable, ya instalada en este proyecto. Úsala en lugar de inventar estilos por tu cuenta.
- Antes de la Fase 1 (Fase 0): comprueba que los comandos /impeccable están disponibles. Si no lo están, dímelo y para. Si lo están, ejecuta /impeccable init (o /impeccable teach, según la versión instalada) con el contexto de este documento. Genera PRODUCT.md y DESIGN.md, enséñamelos y espera mi "adelante".
- Fase 1: usa /impeccable shape para planificar la UX de las pantallas principales (sesión activa, rutinas, historial) antes de escribir código.
- Al terminar cada fase que añada pantallas: ejecuta /impeccable critique, aplica las mejoras con /impeccable polish y resúmeme los cambios.
- Esto es React Native, no web: aplica los principios de Impeccable (jerarquía, tipografía, color, espaciado, estados vacíos y de error) con componentes nativos y StyleSheet. No uses HTML ni CSS. Las herramientas de detección del navegador no aplican a esta app.
- Restricciones que Impeccable NO puede cambiar: modo oscuro por defecto, paleta de 2 colores más neutros, botones grandes para uso con una sola mano, y el icono definido en la sección siguiente.
- Si propone una dependencia nueva, pregúntame antes de instalarla.

## Icono y pantalla de carga
- Icono: una mancuerna en 2D, vista de perfil horizontal: barra central y dos discos a cada lado (el interior más grande que el exterior). Estilo plano y limpio, sin degradados ni sombras. Mancuerna blanca (o gris muy claro) sobre fondo negro puro (#000000).
- Genéralo por código: crea un SVG y un script (scripts/generate-icons.js con la librería sharp) que produzca los PNG.
- Archivos:
  - assets/icon.png: 1024x1024, opaco, sin transparencia (iOS no la admite)
  - assets/adaptive-icon.png: 1024x1024, solo la mancuerna sobre transparente, dentro del 60% central para respetar la zona segura de Android
  - assets/splash-icon.png: la mancuerna sobre fondo negro
  - assets/favicon.png: 48x48
- En app.json: backgroundColor "#000000" para el icono adaptativo y para la pantalla de carga.
- Antes de generar los PNG definitivos, enséñame el SVG (muéstralo o descríbelo con sus medidas) y espera mi confirmación.

## Instalación
- Distribución con EAS Build: genera un APK para Android y documenta los pasos exactos (comandos de eas.json incluidos).
- Si en algún momento una función requiere una build de desarrollo nativa en lugar de Expo Go, avísame antes de usarla.

## Fuera de alcance (no implementar)
Vídeos, social, suscripciones, IA, wearables, Google Sign-In (hasta que yo lo pida).

## Forma de trabajar
Fases:
0. Comprobación de Impeccable y contexto de diseño (PRODUCT.md y DESIGN.md)
1. Estructura, navegación y tema (con /impeccable shape)
2. Base de datos, modelos y carga de la biblioteca de ejercicios
3. Rutinas y ejercicios
4. Sesión activa y temporizador (incluye prueba de audio con Spotify)
5. Historial y ajustes (exportación CSV)
6. Icono, pantalla de carga y build APK
7. Firebase: login opcional y sincronización

Reglas:
- Al empezar cada fase, resume qué vas a hacer y espera mi "adelante".
- Al terminar cada fase, dime cómo probarla antes de pasar a la siguiente.
- No añadas dependencias ni funciones que no estén en este documento sin preguntarme.
- Código modular, tipado, con comentarios solo donde la lógica no sea obvia.

Empieza solo con la Fase 0.

---

## Decisiones de la fase de fotos (petición del autor, 2026-12-20)

- **Fotos de los ejercicios añadidas a petición del autor**: la pestaña Biblioteca y el selector llevan miniatura en cada fila y el detalle lleva foto grande; las pestañas Sesión, Historial y Ajustes quedan SOLO texto — decisión del autor: «yo creo que es mejor que no haya» ahí. **Las fotos viven donde se ELIGE un ejercicio, no donde se planifica o se registra** (editor de rutina y sesión activa sin fotos).
- **Fuente**: la carpeta de imágenes de free-exercise-db (misma licencia The Unlicense que los datos, fase 2): primera posición del movimiento, 868 de 882 ejercicios con foto; las 14 sin foto (propios, listas de combate y cardio, y 3 kettlebell que la fuente no trae) enseñan un **marco vacío honesto con la inicial** — nunca una foto falsa.
- **Blanco y negro** (confirmado por el autor contra color): 360 px de ancho, JPEG q65, ~8 KB por foto, **~7 MB dentro del APK** — funcionan sin internet y sin descargar nada. Crédito actualizado en Acerca de: «Datos y fotografías de free-exercise-db».
- **Miniatura cuadrada con recorte** (decisión del autor contra 3:2 sin recorte): 56×56, `cover` — el sujeto va centrado en el dataset y el bloque cuadrado es del mundo; el héroe del detalle es 3:2 y no recorta nada.
- **Tecla de borrar del teclado numérico**: IBM Plex Mono no trae `⌫` (U+232B) y Android pintaba un tofu (el «rectángulo con X» que veía el autor); sustituida por `←` (U+2190), presente en ambas fuentes — verificado contra el cmap de los TTF. LECCIÓN: los símbolos se comprueban contra el archivo de la fuente antes de usarlos, no de memoria; la inicial del marco vacío extrae con `Array.from` porque un emoji es un par surrogate y `charAt(0)` revienta en el mismo tofu.
- Generador: `scripts/build-photos.mjs` (regenerable; clon local de free-exercise-db como entrada, no se commitea).

## Decisiones de la Fase 0 (respuestas del autor, 2026-12-05)

- Repositorio GitHub «rep»: **público**.
- Idioma de la app: **español**; los nombres de la biblioteca (free-exercise-db) se **traducen al español** en el JSON local y el nombre inglés queda como **alias de búsqueda**.
- Plataformas en uso real: **Android e iPhone** (diseño adaptado a cada plataforma; reparto por APK en Android, Expo Go o build de desarrollo en iPhone).

## Decisiones de la Fase 1 (shape, confirmadas por el autor el 2026-12-05)

- Navegación en sesión activa: **un ejercicio a la vez**, con una tira compacta arriba para saltar a cualquier otro de la rutina.
- Las sesiones nacen de rutinas y también **«sueltas»**: sesión vacía con ejercicios añadidos al vuelo desde la biblioteca (añadido al alcance con permiso explícito del autor).
- Pestaña Sesión sin entrenamiento en curso: **«elegir y empezar»** — última rutina destacada, EMPEZAR en un toque y sesión suelta como secundaria; sin rutinas, el vacío enseña el mecanismo y manda a crear la primera.
- **Fuentes autorizadas**: Oswald e IBM Plex Mono vía `@expo-google-fonts` (única dependencia nueva que el diseño añade al stack del pliego).

## Decisiones de la Fase 7 (Firebase, 2026-12-15)

- **Firebase JS SDK** (`firebase@13`, vía `npx expo install firebase`): funciona en Expo Go sin build nativa — elegido por la doc oficial para Auth+Firestore.
- **Persistencia del login autorizada por el autor**: `@react-native-async-storage/async-storage` con el patrón oficial de Firebase para RN (`initializeAuth` + `getReactNativePersistence`); sin él el login se perdería al cerrar la app.
- **Configuración en `.env`** con variables `EXPO_PUBLIC_FIREBASE_*` (`.env.example` commiteado como plantilla; `.env` ignorado por git, regla del pliego). El guard `firebaseConfigured` es todo-o-nada: sin .env la app vive exactamente igual, sin nube y sin inicializar Firebase (probado).
- **Sin .env, la sección Cuenta** explica que todo funciona sin conexión y enlaza docs/FIREBASE.md (consola paso a paso + reglas de Firestore `/users/{uid}/sessions/{id}` que aíslan a cada usuario).
- **La cola de sincronización ES la base local** (migración v3: `sessions.syncedAt`): sesiones terminadas con syncedAt a NULL; UNA escritura por sesión (runTransaction; gana el updatedAt más reciente), reintentos en 3 momentos (login, fin de sesión, volver del segundo plano) sin bloquear jamás la UI; la sección Cuenta muestra la cola en vivo (useFocusEffect).
- Hueco de tipos de firebase v13 en RN documentado y resuelto con augment en `src/types/firebase-auth.d.ts` (la firma oficial expuesta donde TS la ve; runtime siempre la tuvo).
- Google Sign-In NO implementado (fuera de alcance salvo petición expresa).

## Decisiones de la Fase 6 (icono, splash y APK, 2026-12-14)

- **Icono confirmado por el autor**: mancuerna 2D de perfil en blanco puro `#FFFFFF` sobre negro puro `#000000`, con barra 600×40, discos interiores 80×320 (más grandes), discos exteriores 40×200 y esquinas radio 10 — plana, sin degradados ni sombras. Los SVG fuente (`assets/icon.svg`, `assets/adaptive-icon.svg`) se commitean junto a los PNG.
- **Escalas**: `icon.png` con la mancuerna al 72% del lienzo (presencia en la pantalla de inicio; iOS exige opaco); `adaptive-icon.png` solo la mancuerna sobre transparente al 58,6% (dentro del 60% central = 614 px de la zona segura de Android); `splash-icon.png` sobre negro al 58,6%; `favicon.png` 48×48 con la variante al 72%.
- **Splash**: `backgroundColor #000000` e `imageWidth 200` (el pliego fija el negro para icono adaptativo y pantalla de carga). Nota documentada de Expo: el splash solo se ve fiel en el APK, no en Expo Go.
- **APK**: `eas.json` con perfil `apk` (`android.buildType: "apk"`), package `com.arandabarbadev.rep` fijado en app.json, y pasos exactos en `docs/INSTALACION.md` (eas login → eas init → eas build → adb o descarga directa). Sharp instalada como devDependency (la librería que fija el pliego).
- Las plantillas de assets del template (react logo, expo icon…) retiradas: solo viven los assets del mundo.

## Decisiones de la Fase 5 (historial y ajustes CSV, 2026-12-12)

- **CSV para Excel en español**: separador `;` (la coma es de los decimales), coma decimal en los números y BOM UTF-8 para que Excel lo abra sin asistente; una fila por serie con su contexto (fecha, rutina, ejercicio, tipo, equipamiento, serie, peso en kg, reps, RPE, duración, distancia, notas). Confirmado con el autor al aprobar la fase.
- **Módulos del SDK usados para exportar**: `expo-file-system` (API nueva `File`/`Paths`, verificada contra la doc oficial) y `expo-sharing` (`shareAsync` con mimeType `text/csv`); el archivo se comparte por la hoja del sistema (Excel, Drive, correo) y su nombre lleva la fecha.
- El reloj de descanso es accesible (rol `timer` + «quedan 01:23») pero **sin** `accessibilityLiveRegion`: anunciar cada segundo con música sonando es hostil; la háptica sigue siendo el aviso del fin (decisión documentada en el componente).
- Cerrar una sesión vacía ya no miente: el panel de fin avisa «Nada registrado: la sesión se descartará» (hairline rojo + tinta, el estado de error de DESIGN.md), el plato dice CERRAR SESIÓN y el DESCARTAR redundante desaparece.

## Decisiones de la Fase 4 (sesión activa y temporizador, 2026-12-10)

- **El objetivo queda CONGELADO en cada entrada de sesión** (migración v2): editar la rutina después jamás reescribe la historia, y la sesión suelta también lleva plan propio.
- **ANTERIOR excluye la sesión en curso** (es «la última sesión», no la de hoy); RÉCORD y la tira de volumen son globales y se recalculan en vivo.
- Critique 34/40; aplicado con permiso del autor: **P1** el peso se registra también en calistenia (el pliego lo fija: «fuerza / calistenia: peso, repeticiones, RPE opcional»), **P1** el descanso recupera su plato blanco con la etiqueta del surface brief (SIGUIENTE SERIE / SIGUIENTE RONDA, elegido por el autor contra «saltar descanso» en blanco) y **P2** las rondas de combate visten de rondas (R1…, DESHACER RONDA). Los **P3** (aviso de sesión vacía al guardar; RestClock con accessibilityLabel) quedan anotados para la Fase 5.
- El aviso del temporizador vive en el SISTEMA (notificación programada + háptica): llega a su hora con la app cerrada; el reloj en pantalla es estado local y no se recupera si se mata la app a mitad de descanso (límite documentado).

## Decisiones de la Fase 3 (rutinas, 2026-12-09)

- **Editor con confirmación de salida**: al salir de una rutina con cambios sin guardar, la app pregunta antes de descartar (Alert nativo: Quedarse / Descartar), con `usePreventRemove` de Expo Router SDK 58. Confirmado por el autor.
- El plan objetivo de cada ejercicio se ve siempre bajo su nombre (filas del editor y del detalle), sin necesidad de seleccionar la fila.

## Decisiones de la Fase 2 (biblioteca, 2026-12-06)

- **Idioma de los ejercicios**: el español de gimnasio conserva en inglés los términos que ya usa en inglés (press, curl, crunch, swing, pullover, hip thrust…); el resto del nombre va en español. El nombre inglés queda como alias de búsqueda. Confirmado por el autor tras revisar las 882 traducciones.
- **Mapeo de categorías de free-exercise-db**: strength/powerlifting/strongman/olympic weightlifting → fuerza (y → calistenia cuando el equipamiento es «body only»); stretching → movilidad; cardio → cardio; plyometrics → cardio (acondicionamiento). Confirmado con los datos reales del dataset antes de mapear.
