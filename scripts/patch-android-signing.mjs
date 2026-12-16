// Parchea la firma del build Android generado por `expo prebuild` para que el
// APK de release firme con el keystore ESTABLE (REP_KEYSTORE_B64 en GitHub
// Actions) en vez de la clave debug efímera del template. Así cada nuevo APK
// se instala como actualización del anterior, no como reinstalación.
// Uso (en CI, tras prebuild): node scripts/patch-android-signing.mjs

import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'android/app/build.gradle';
let src = readFileSync(FILE, 'utf8');

// 1) Bloque release en signingConfigs, con guarda: solo cuando gradle.properties trae las props.
const releaseBlock = `signingConfigs {
        release {
            if (project.hasProperty('MYAPP_RELEASE_STORE_FILE')) {
                storeFile file(MYAPP_RELEASE_STORE_FILE)
                storePassword MYAPP_RELEASE_STORE_PASSWORD
                keyAlias MYAPP_RELEASE_KEY_ALIAS
                keyPassword MYAPP_RELEASE_KEY_PASSWORD
            }
        }`;
if (!src.includes('signingConfigs {')) {
  throw new Error('No encuentro el bloque signingConfigs en build.gradle');
}
src = src.replace('signingConfigs {', releaseBlock);

// 2) El buildType release (el SEGUNDO signingConfigs.debug del archivo) apunta al release.
//    El primero pertenece al buildType debug y se queda como está.
const MARK = 'signingConfig signingConfigs.debug';
const first = src.indexOf(MARK);
const second = src.indexOf(MARK, first + 1);
if (first === -1 || second === -1) {
  throw new Error('Esperaba dos signingConfigs.debug (debug + release); no las encuentro');
}
src = src.slice(0, second) + 'signingConfig signingConfigs.release' + src.slice(second + MARK.length);

writeFileSync(FILE, src);
console.log('Firma release parcheada en android/app/build.gradle');
