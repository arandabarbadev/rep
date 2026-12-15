# Activar el respaldo en la nube (Firebase, fase 7)

OPCIONAL: la app funciona completa sin cuenta y sin nube. Esto añade una copia
de seguridad de tus sesiones terminadas — una sola escritura por sesión, nunca
una por serie, y la app jamás se queda esperando a la red.

## 1. Crear el proyecto de Firebase (5 minutos, gratis)

1. Entra en https://console.firebase.google.com con tu cuenta de Google.
2. **Crear un proyecto** (o añadir uno existente) — nómbralo como quieras, p. ej. `rep-entrenamiento`. Puedes desactivar Google Analytics (no lo usamos).
3. En el proyecto: **Compilación → Autenticación → Comenzar → Proveedor Email/Password → Habilitar → Guardar**.
4. En la rueda de ajustes (⚙ arriba a la izquierda) → **Configuración del proyecto → Tus apps → Icono Web (`</>`)** → **Registrar app** (el apodo da igual).
5. Copia el objeto `firebaseConfig` que te enseña (apiKey, authDomain, projectId, messagingSenderId, appId).

## 2. Activar Firestore

1. **Compilación → Firestore Database → Crear base de datos**.
2. **Reglas** — pega ESTAS y publica (cada usuario solo ve lo suyo, pliego):

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{uid}/sessions/{sessionId} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```

3. **Índices** no necesitas: cada sesión es un documento plano.

## 3. Configurar la app (tu móvil)

1. En la raíz del proyecto: copia `.env.example` como `.env` (ya está ignorado por git — jamás se sube).
2. Rellena los cinco valores `EXPO_PUBLIC_FIREBASE_*` con tu firebaseConfig del paso 1.5.
3. Reinicia el servidor: `npx expo start` (las variables se leen al arrancar).
4. En la app: **Ajustes → Cuenta → CREAR CUENTA NUEVA** con tu email y contraseña.
5. Entrena. Al **terminar** una sesión, sube a `/users/<tu-uid>/sessions/<id-de-sesion>` — lo puedes ver en la consola de Firestore.

## Notas

- **Sin conexión**: las sesiones terminadas esperan en cola (`syncedAt` a NULL en SQLite) y suben al recuperar red o volver a abrir la app; nunca se pierden.
- **Privacidad**: la configuración viaja en `.env`, fuera del repositorio (regla del pliego). Las reglas de Firestore impiden que otro usuario lea tus sesiones.
- **Sin nube**: borra el `.env` y la sección Cuenta explica cómo activarla cuando quieras; nada más cambia.
- Google Sign-In NO está implementado (fuera de alcance del pliego salvo que lo pidas).
