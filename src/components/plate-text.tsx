import { Text, type TextProps } from 'react-native';

import { colors, fonts } from '@/theme';

type PlateWeight = 'regular' | 'semibold' | 'bold';

const FAMILIES: Record<PlateWeight, string> = {
  regular: fonts.plateRegular,
  semibold: fonts.plateMedium,
  bold: fonts.plate,
};

interface Props extends TextProps {
  size?: number;
  weight?: PlateWeight;
  tracking?: number;
  dim?: boolean;
  /** El color viaja al estilo; TextProps ya no lo lleva como prop. */
  color?: string;
}

/**
 * Placa de nombre del mundo «La retransmisión»: Oswald condensada, siempre versalitas.
 * Nombres de ejercicio, rutinas, pantallas y la acción del plato blanco.
 */
export function PlateText({ size = 20, weight = 'bold', tracking, dim, color, style, ...rest }: Props) {
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: FAMILIES[weight],
          fontSize: size,
          letterSpacing: tracking,
          textTransform: 'uppercase',
          color: dim ? colors.inkDim : color,
        },
        style,
      ]}
    />
  );
}
