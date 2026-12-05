import { Text, type TextProps } from 'react-native';

import { colors, fonts } from '@/theme';

type DataWeight = 'light' | 'regular' | 'semibold' | 'bold';

const FAMILIES: Record<DataWeight, string> = {
  light: fonts.dataLight,
  regular: fonts.dataRegular,
  semibold: fonts.dataMedium,
  bold: fonts.data,
};

interface DataTextProps extends TextProps {
  size?: number;
  weight?: DataWeight;
  tracking?: number;
  dim?: boolean;
  /** El color viaja al estilo; TextProps ya no lo lleva como prop. */
  color?: string;
}

/**
 * Toda cifra de la app: IBM Plex Mono (monoespaciada = tabular por definición).
 * Pesos, repeticiones, tiempos, fechas y la cuenta del reloj de descanso.
 */
export function DataText({ size = 13, weight = 'regular', tracking, dim, color, style, ...rest }: DataTextProps) {
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: FAMILIES[weight],
          fontSize: size,
          letterSpacing: tracking,
          color: dim ? colors.inkDim : color,
        },
        style,
      ]}
    />
  );
}

interface LabelProps extends TextProps {
  size?: number;
  tracking?: number;
  color?: string;
}

/**
 * Rótulo de dato: mono versalita, pequeño, con tracking.
 * La voz de ANTERIOR, RÉCORD, DESCANSO, VOLUMEN…
 */
export function Label({ size = 9, tracking = 1.6, color = colors.inkDim, style, ...rest }: LabelProps) {
  return (
    <DataText
      {...rest}
      size={size}
      weight="semibold"
      tracking={tracking}
      color={color}
      style={[{ textTransform: 'uppercase' }, style]}
    />
  );
}
