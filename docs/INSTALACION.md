# Instalar REP en Android

## El camino normal: APK desde GitHub (sin cuentas ni comandos)

El APK se compila solo en GitHub Actions (`build-apk.yml`): el mismo gradle
que usa EAS Build, corriendo en la nube de GitHub. Nada que instalar en tu PC.

1. Entra en **github.com/arandabarbadev/rep/actions** y espera a que el run
   «APK» acabe en verde (o pide que se lance uno: `gh workflow run build-apk.yml`).
2. Baja el APK del **release** publicado: la página **Releases** del repo
   tiene cada versión con su `rep-<versión>.apk` listo para instalar.
3. Ábrelo en el móvil (envíate el enlace, o descárgalo desde el navegador del
   móvil con sesión de GitHub iniciada) y acepta «instalar apps desconocidas».

**Actualizaciones**: cada nuevo APK firma con la misma clave (secretos cifrados
`REP_KEYSTORE_B64`/`REP_KEYSTORE_PASS` del repo), así que se instala encima del
anterior sin desinstalar. La copia maestra de esa clave y su contraseña vive en
`C:\Users\Usuario\rep-signing\` — **guárdala**: sin ella, una máquina nueva no
podría firmar actualizaciones compatibles.

## El camino EAS (alternativa, por si algún día lo prefieres)

Requiere cuenta gratuita de Expo (https://expo.dev/signup):

```
npx eas-cli login
npx eas-cli init
npx eas-cli build -p android --profile apk
```

El perfil `apk` de `eas.json` fija `android.buildType: "apk"`; al terminar, la
consola imprime el enlace de descarga. **Con los secretos de firma ya en el
repo, EAS también puede firmar estable** añadiendo al perfil las credenciales —
pero el camino de GitHub es el que ya funciona solo.

## Notas

- **El icono y la pantalla de carga solo se ven de verdad en el APK**: Expo Go
  muestra su propio icono y no replica fielmente el splash (limitación de Expo).
- El nombre de paquete de Android es `com.arandabarbadev.rep` (fijado en app.json).
- En iPhone: Expo Go o una build de desarrollo (decisión de la Fase 0); no hay
  APK para iOS.
