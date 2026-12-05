# REP

App móvil de registro de entrenamiento: offline-first, en español, pensada para usarse
con una mano en plena sesión y sin interrumpir jamás tu música.

Stack: React Native + Expo (TypeScript), Expo Router, expo-sqlite (fase 2+), Zustand (fase 2+).

Estado: **Fase 1 completa** — estructura, navegación y tema «La retransmisión», con las
cuatro pestañas (Sesión, Rutinas, Historial, Ajustes) funcionando con datos de muestra.
El plan completo de fases y las reglas del proyecto viven en [docs/PLIEGO.md](docs/PLIEGO.md).
Contexto de producto y de diseño: [PRODUCT.md](PRODUCT.md) y [DESIGN.md](DESIGN.md).

## Probar en tu móvil

1. `npm install`
2. `npx expo start`
3. Escanea el código QR con **Expo Go** (Android o iPhone).

## Estructura

- `src/app/` — pantallas (Expo Router): `(tabs)/` con Sesión, Rutinas, Historial y Ajustes;
  detalles en `rutina/[id]` y `sesion/[id]`.
- `src/components/` — componentes del mundo visual; tokens en `src/theme.ts`.
- `src/data/sample.ts` — datos de muestra de la Fase 1 (SQLite llega en la Fase 2).

## Créditos

- Biblioteca de ejercicios (fase 2): [free-exercise-db](https://github.com/yuhonas/free-exercise-db)
  de yuhonas — The Unlicense (dominio público), citada en la app en Ajustes > Acerca de.
- Icono (fase 6): mancuerna propia, generada por código.
