# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Stack

Confirmado por el autor en el pliego fundacional (2026-12-05): React Native con Expo (TypeScript) y Expo Router; expo-sqlite como fuente de verdad local (offline-first); Zustand para el estado; expo-haptics, expo-audio y expo-notifications (aviso del temporizador con la app en segundo plano); Firebase (Auth + Firestore) solo en la fase 7 con su configuración en variables de entorno, nunca en el código ni en el repositorio; distribución con EAS Build (APK para Android, pasos documentados en eas.json). Regla del autor: verificar cada API de Expo o Firebase en la documentación oficial actual antes de usarla; no usar APIs de memoria.

## Users

El propio autor (Rafa) como usuario principal: entrena fuerza, calistenia, cardio, movilidad y combate (golpeo al saco, sombra, sparring, cuerda, trabajo de pads), registra sus sesiones en el móvil con una sola mano mientras entrena y con música de fondo (Spotify) sonando siempre. La app funciona completa sin cuenta; el login opcional de la fase 7 añade respaldo en la nube, no es requisito.

## Product Purpose

«REP» es una app de registro de entrenamiento offline-first: crear rutinas, ejecutar la sesión activa registrando según el tipo de ejercicio (peso y repeticiones en fuerza/calistenia; duración, distancia y ritmo en cardio; rondas y descansos en combate; duración en movilidad), con temporizador de descanso configurable que funciona en segundo plano y que jamás interrumpe la música de fondo, historial completo, último resultado y récord visibles por ejercicio, sugerencia de progresión, registro rápido prellenado y exportación CSV. El éxito: registrar una sesión entera con una mano, sin perder la música ni el ritmo del entrenamiento, y que ningún registro se pierda nunca.

## Positioning

Un registro de entrenamiento que no pelea con la música: avisos del temporizador por vibración háptica y notificación local (sonido solo si el usuario lo activa), sesión de audio en modo mezcla (mixWithOthers) en iOS y sin robo de foco en Android; SQLite como fuente de verdad con borrado lógico (UUID, createdAt, updatedAt, deletedAt) y sincronización opcional por sesión terminada — una sola escritura a Firestore por sesión, no una por serie — con cola de reintentos si no hay red.

## Operating Context

- Se usa en el gimnasio o en casa: móvil en una mano, entre series y rondas, sudor, prisas y música sonando de fondo.
- Uso real en ambas plataformas: Android (distribución por APK con EAS Build) e iPhone (Expo Go o build de desarrollo).
- Idioma español: interfaz y ejercicios. La biblioteca carga desde un JSON local basado en free-exercise-db con los nombres traducidos al español y el nombre inglés como alias de búsqueda («bench press» encuentra «Press de banca»); lista propia añadida de ejercicios de combate y cardio general porque el dataset cubre poco de eso.
- Construcción por fases (0-7) acordadas con el autor: al empezar cada fase se resume y se espera su «adelante»; al terminar, se explica cómo probarla. El repositorio de GitHub es público.
- El icono y la pantalla de carga se generan por código: SVG + scripts/generate-icons.js con sharp.

## Capabilities and Constraints

- Modelo de datos común: cada entidad con id UUID, createdAt, updatedAt y deletedAt (borrado lógico) para poder sincronizar después.
- El tipo de ejercicio decide qué se registra: fuerza/calistenia (peso, repeticiones, RPE opcional), cardio (duración, distancia opcional, ritmo calculado), combate (rondas, duración de ronda, descanso entre rondas), movilidad (duración).
- Marcar una serie como hecha inicia el descanso automáticamente; el temporizador es configurable por ejercicio con +15s/-15s y funciona en segundo plano.
- Sesión suelta (decisión del autor en el shape de la Fase 1, 2026-12-05): además de empezar desde una rutina, se puede empezar una sesión vacía y añadir ejercicios al vuelo desde la biblioteca.
- Navegación en sesión activa (shape, Fase 1): un ejercicio a la vez con una tira compacta arriba para saltar entre ellos; la pestaña Sesión sin entrenamiento en curso es «elegir y empezar» (última rutina destacada, EMPEZAR en un toque, sesión suelta como acción secundaria).
- Nunca pausar el audio de terceros (Spotify u otro). Probar el temporizador con Spotify sonando en un móvil real.
- El usuario puede crear ejercicios propios y elegir su tipo de registro; buscador y filtros por tipo, grupo muscular y equipamiento.
- Firebase (fase 7, opcional): Auth email/contraseña, reglas de Firestore que limitan cada usuario a /users/{uid}/, conflicto: gana el updatedAt más reciente, nunca bloquear la UI esperando a Firebase. Google Sign-In queda como mejora posterior (requiere build de desarrollo nativa) y solo se hace si el autor lo pide.
- Fuera de alcance: vídeos, social, suscripciones, IA, wearables, Google Sign-In (salvo petición expresa).
- Sin dependencias ni funciones fuera del pliego sin preguntar al autor antes.

## Brand Commitments

- Nombre definitivo: REP.
- Idioma (regla del autor, 2026-12-06): español, pero el español de gimnasio conserva en inglés los términos que ya usa en inglés (press, curl, crunch, swing, pullover, hip thrust…); el resto de cada nombre de ejercicio va en español, con el nombre original en inglés como alias de búsqueda.
- Restricciones que el diseño no puede cambiar (fijadas por el autor): modo oscuro por defecto, paleta de 2 colores más neutros, botones grandes pensados para usar con una sola mano, y el icono definido.
- Icono: mancuerna 2D vista de perfil horizontal — barra central y dos discos a cada lado (el interior más grande que el exterior) —, estilo plano y limpio, sin degradados ni sombras; mancuerna blanca (o gris muy claro) sobre fondo negro puro #000000. Assets: icon.png 1024x1024 opaco, adaptive-icon.png solo la mancuerna en el 60% central, splash-icon.png sobre negro, favicon.png 48x48.

## Evidence on Hand

- Pliego fundacional completo del autor: docs/PLIEGO.md (fuente de verdad del producto; ninguna función fuera de él sin permiso).
- Biblioteca de ejercicios: dataset abierto free-exercise-db (yuhonas, GitHub), licencia The Unlicense (dominio público), verificada contra el repositorio el 2026-12-05 y citada en Ajustes > Acerca de. Esquema con categorías (strength, powerlifting, stretching, cardio, plyometrics, olympic weightlifting, strongman), equipamiento y grupos musculares que se mapean a los tipos del autor.
- No existen assets gráficos previos: el icono se genera por código en la fase 6.

## Product Principles

1. La música es sagrada: la app nunca interrumpe el audio de fondo; sus avisos son hápticos y silenciosos por defecto.
2. Offline-first, SQLite es la verdad: la nube es respaldo opcional, nunca requisito ni bloqueo.
3. El pulgar manda: registrar una serie es un toque; todo al alcance de una mano.
4. El historial trabaja: última sesión y récord visibles antes de escribir; la app sugiere progresión, no interroga.
5. Registrar rápido: valores prellenados de la sesión anterior y teclado numérico propio.

## Accessibility & Inclusion

- Botones grandes para uso con una sola mano; modo oscuro por defecto.
- Avisos del temporizador independientes del sonido (vibración + notificación local), útiles con la música a tope o el teléfono en silencio.
