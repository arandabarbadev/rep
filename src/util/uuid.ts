/**
 * UUID v4 (RFC 4122) sin dependencias (regla del pliego: nada nuevo sin permiso).
 * Math.random no es criptográfico, pero estos ids son locales, no secretos y
 * enrutados por índice único — suficiente hasta la sincronización (fase 7).
 */
export function uuid(): string {
  const hex = '0123456789abcdef';
  const out: string[] = [];
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out.push('-');
    else out.push(hex[Math.floor(Math.random() * 16)]);
  }
  out[14] = '4'; // versión 4
  out[19] = hex[8 + Math.floor(Math.random() * 4)]; // variante RFC 4122
  return out.join('');
}
