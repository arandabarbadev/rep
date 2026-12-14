// scripts/generate-icons.js — produce los PNG del icono de REP desde los SVG
// autorizados (assets/icon.svg y assets/adaptive-icon.svg), con sharp (pliego, fase 6).
// Uso: node scripts/generate-icons.js
//
// Un solo diseño, dos escalas:
//   - 72% del lienzo (viewBox recortado y centrado) para icon.png y favicon.png.
//   - 58,6% (el SVG tal cual, 600 px) para adaptive-icon.png (zona segura
//     Android: el 60% central son 614 px) y splash-icon.png (con aire).
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// 1024 × (600/740) ≈ 830 → la mancuerna de 600 px aparece a 740 px (72% del lienzo).
const TIGHT_VIEWBOX = 'viewBox="97 97 830 830"';
const NATURAL_VIEWBOX = 'viewBox="0 0 1024 1024"';

function withViewBox(svg, viewBox) {
  return svg.replace('viewBox="0 0 1024 1024"', viewBox);
}

async function main() {
  const icon = fs.readFileSync(path.join(ROOT, 'assets', 'icon.svg'), 'utf8');
  const adaptive = fs.readFileSync(path.join(ROOT, 'assets', 'adaptive-icon.svg'), 'utf8');
  const out = (name) => path.join(ROOT, 'assets', name);

  // icon.png — 1024×1024 OPACO (iOS no admite transparencia), mancuerna al 72%.
  await sharp(Buffer.from(withViewBox(icon, TIGHT_VIEWBOX)))
    .flatten({ background: '#000000' })
    .png()
    .toFile(out('icon.png'));

  // adaptive-icon.png — SOLO la mancuerna sobre transparente, dentro del 60% central.
  // El fondo #000000 lo pone app.json (backgroundColor del icono adaptativo).
  await sharp(Buffer.from(withViewBox(adaptive, NATURAL_VIEWBOX)))
    .png()
    .toFile(out('adaptive-icon.png'));

  // splash-icon.png — la mancuerna sobre fondo negro, con aire (58,6%).
  await sharp(Buffer.from(withViewBox(icon, NATURAL_VIEWBOX)))
    .flatten({ background: '#000000' })
    .png()
    .toFile(out('splash-icon.png'));

  // favicon.png — 48×48 con la variante al 72% para que se lea pequeño.
  await sharp(Buffer.from(withViewBox(icon, TIGHT_VIEWBOX)))
    .flatten({ background: '#000000' })
    .resize(48, 48)
    .png()
    .toFile(out('favicon.png'));

  console.log('assets/: icon.png, adaptive-icon.png, splash-icon.png y favicon.png generados');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
