// Tokens del mundo «La retransmisión» — DESIGN.md es la autoría; estos son sus valores en código.

export const colors = {
  /** Negro de producción: el suelo de TODA la app. */
  ground: '#0A0B0D',
  /** Panel plano para la zona de descanso y fondos de bloque. */
  panel: '#131518',
  /** Hairline estructural de 1px — divide, nunca encajona. */
  hairline: '#26282C',
  /** Hairline fuerte para bordes de chips y steppers. */
  hairlineStrong: '#3A3D42',
  /** Tinta: texto y datos. */
  ink: '#F2F3F0',
  /** Atenuado: rótulos, metadatos, pestañas inactivas. */
  inkDim: '#9BA1A6',
  /** Pendiente: cifras aún no vivas (4,6:1 sobre ground — pasa AA). */
  inkOff: '#767C82',
  /** Rojo de trabajo: esfuerzo, récord. SOLO como dato. */
  work: '#E5484D',
  /** Azul de descanso: el momento en vivo (descanso, serie en curso). SOLO como dato. */
  rest: '#4C9AFF',
  /** El plato blanco: la única superficie plena de la pantalla (acción primaria). */
  plate: '#F2F3F0',
  /** Tinta sobre el plato blanco. */
  plateInk: '#0A0B0D',
} as const;

// Familias cargadas en src/app/_layout.tsx; los nombres son las claves del mapa de useFonts.
// Ojo: el paquete de IBM Plex Mono exporta IBMPlexMono_* (sin guion).
export const fonts = {
  plate: 'Oswald_700Bold',
  plateMedium: 'Oswald_600SemiBold',
  plateRegular: 'Oswald_500Medium',
  data: 'IBMPlexMono_700Bold',
  dataMedium: 'IBMPlexMono_600SemiBold',
  dataRegular: 'IBMPlexMono_500Medium',
  dataLight: 'IBMPlexMono_400Regular',
} as const;

export const spacing = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  /** Objetivo táctil mínimo: 48 dp (Android) / 44 pt (iPhone), ley del pliego. */
  touch: 48,
} as const;

export const radius = {
  none: 0,
  /** Radio de chip/stepper/plato del boceto. Nada supera 4. */
  small: 3,
} as const;
