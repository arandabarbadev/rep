// Fechas en la voz del mundo: «VIE 5 DIC». Sin Intl, sin sorpresas de Hermes.

const DIAS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

function parts(d: Date): string {
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
}

/** Fecha de hoy: «VIE 5 DIC». */
export function formatToday(d = new Date()): string {
  return parts(d);
}

/** Marca de tiempo arbitraria: «MIÉ 3 DIC». */
export function formatDate(ts: number): string {
  return parts(new Date(ts));
}
