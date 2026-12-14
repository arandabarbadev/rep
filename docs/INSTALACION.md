# Instalar REP en Android — APK por EAS Build

Pasos exactos para generar e instalar el APK (pliego: «Distribución con EAS Build»).

## Requisitos

- Node.js (el mismo con el que corres `npx expo start`).
- Una cuenta gratuita de Expo: https://expo.dev/signup (el build corre en la nube de Expo; la cuenta gratuita incluye builds limitados por mes).

## Pasos

1. **Entrar en tu cuenta de Expo** (una vez por máquina):

   ```
   npx eas-cli login
   ```

2. **Vincular el proyecto** (una vez; escribe `extra.eas.projectId` en app.json — ese id no es secreto y se commitea):

   ```
   npx eas-cli init
   ```

3. **Lanzar el build del APK** (usa el perfil `apk` de eas.json, que fija `android.buildType: "apk"`):

   ```
   npx eas-cli build -p android --profile apk
   ```

   El build tarda unos minutos en la nube. Al terminar, la consola imprime un enlace de descarga directo al `.apk` (también hay QR).

4. **Instalar en el móvil**:
   - Opción A: abre el enlace de descarga en el móvil (o envíatelo por correo/WhatsApp), descarga el `.apk` y ábrelo; Android pedirá permitir «instalar apps desconocidas» para tu navegador — acéptalo y instala.
   - Opción B con el móvil conectado por USB y depuración USB activada:

     ```
     adb install ruta/al/rep.apk
     ```

## Notas

- **El icono y la pantalla de carga solo se ven de verdad en el APK** (o en una build): Expo Go muestra su propio icono y no replica fielmente el splash (limitación documentada de Expo).
- `eas.json` vive en la raíz: el perfil `apk` produce el `.apk`; el formato por defecto de EAS es `.aab` (para Google Play), que no se puede instalar directamente.
- El nombre de paquete de Android es `com.arandabarbadev.rep` (fijado en app.json para que el build no pregunte).
- En iPhone: Expo Go o una build de desarrollo (decisión de la Fase 0); no hay APK para iOS.
