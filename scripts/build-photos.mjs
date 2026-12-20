#!/usr/bin/env node
/**
 * Genera las fotos de los ejercicios (src/assets/photos/*.jpg) a partir de una
 * copia local del dataset free-exercise-db (The Unlicense, dominio público —
 * misma licencia que los datos de la biblioteca, fase 2).
 *
 * - Blanco y negro, 360 px de ancho, JPEG q65 (mozjpeg): la fuente es 850 px a
 *   color; el mundo «La retransmisión» pide gris sobre negro y el peso importa
 *   (van DENTRO del APK: ~8 KB por foto, ~8 MB las 868).
 * - Una foto por ejercicio: la primera posición del movimiento (images[0]).
 * - Nombre de archivo = UUID de biblioteca con guiones → guiones bajos
 *   (Android exige [a-z0-9_] en nombres de recurso; Metro deriva el recurso
 *   de la ruta del archivo).
 * - Regenera src/data/photos.ts: mapa id → require estático (Metro analiza
 *   require de forma estática; literal por literal, nunca dinámico).
 *
 * Los ejercicios sin foto (propios, listas de combate/cardio y 3 kettlebell
 * que la fuente no trae) quedan fuera del mapa: la UI enseña el marco vacío
 * honesto con su inicial. Nada de fotos falsas.
 *
 * Uso: node scripts/build-photos.mjs <ruta-a-free-exercise-db>
 *   <ruta-a-free-exercise-db> = checkout del repo con la carpeta exercises/
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const fdedbRoot = process.argv[2];
if (!fdedbRoot || !existsSync(join(fdedbRoot, 'exercises'))) {
  console.error('Uso: node scripts/build-photos.mjs <ruta-a-free-exercise-db>');
  console.error('  (checkout del repo con la carpeta exercises/)');
  process.exit(1);
}

const OUT_DIR = join(repoRoot, 'src/assets/photos');
const MAP_FILE = join(repoRoot, 'src/data/photos.ts');
const WIDTH = 360;

/* Mismo UUID v5 que scripts/build-library.mjs: id de biblioteca = uuidV5(`free-exercise-db:${id del dataset}`). */
const NAMESPACE = Buffer.from('7265702d-6c69-6272-617279'.replace(/-/g, ''), 'hex'); // "rep-library"
function uuidV5(name) {
  const hash = createHash('sha1').update(Buffer.concat([NAMESPACE, Buffer.from(name)])).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50; // versión 5
  hash[8] = (hash[8] & 0x3f) | 0x80; // variante RFC
  const h = hash.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

const dataset = JSON.parse(readFileSync(join(repoRoot, 'scripts/source/exercises.json'), 'utf8'));
const records = Array.isArray(dataset) ? dataset : (dataset.exercises ?? dataset.data ?? []);
const library = JSON.parse(readFileSync(join(repoRoot, 'src/data/library.json'), 'utf8'));
const libraryIds = new Set(library.map((e) => e.id));

/* La foto solo se empareja si su UUID existe de verdad en la biblioteca:
 * si el traductor de la fase 2 descartó un registro, no generamos huérfanos. */
const wanted = [];
for (const r of records) {
  const id = uuidV5(`free-exercise-db:${r.id ?? r.name}`);
  if (!libraryIds.has(id)) continue;
  const first = Array.isArray(r.images) && r.images.length > 0 ? r.images[0] : null;
  if (!first) continue;
  const src = join(fdedbRoot, 'exercises', first);
  if (!existsSync(src)) {
    console.warn(`  sin foto en la fuente: ${r.id}`);
    continue;
  }
  wanted.push({ id, src });
}

mkdirSync(OUT_DIR, { recursive: true });

/* Limpieza de huérfanos de builds anteriores (regeneración completa). */
for (const f of readdirSync(OUT_DIR)) {
  if (f.endsWith('.jpg')) rmSync(join(OUT_DIR, f));
}

let totalBytes = 0;
const entries = [];
for (const { id, src } of wanted) {
  const safe = id.replace(/-/g, '_');
  const out = join(OUT_DIR, `${safe}.jpg`);
  const buf = await sharp(src)
    .resize({ width: WIDTH, withoutEnlargement: true })
    .grayscale()
    .jpeg({ quality: 65, mozjpeg: true })
    .toBuffer();
  writeFileSync(out, buf);
  totalBytes += buf.length;
  entries.push([id, `../assets/photos/${safe}.jpg`]);
}

/* Mapa para Metro: require estático, ordenado por id para diffs deterministas. */
entries.sort(([a], [b]) => (a < b ? -1 : 1));
const mapLines = entries
  .map(([id, path]) => `  '${id}': require('${path}'),`)
  .join('\n');
writeFileSync(
  MAP_FILE,
  `// GENERADO por scripts/build-photos.mjs — no editar a mano.
// Foto (primera posición, blanco y negro) de los ejercicios de la biblioteca
// que tienen foto en free-exercise-db. Los ausentes enseñan el marco vacío
// honesto en la UI. require estático: Metro analiza cada literal, jamás dinámico.
export const EXERCISE_PHOTOS: Record<string, number> = {
${mapLines}
};
`,
);

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`Fotos: ${entries.length} de ${library.length} ejercicios`);
console.log(`Peso total: ${kb(totalBytes)} (media ${kb(Math.round(totalBytes / Math.max(1, entries.length)))})`);
const outFiles = readdirSync(OUT_DIR).filter((f) => f.endsWith('.jpg'));
const onDisk = outFiles.reduce((a, f) => a + statSync(join(OUT_DIR, f)).size, 0);
console.log(`En disco: ${outFiles.length} archivos, ${kb(onDisk)}`);
