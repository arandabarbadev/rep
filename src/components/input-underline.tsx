import { TextInput, type TextInputProps } from 'react-native';

import { colors, fonts } from '@/theme';

/**
 * Input del mundo: sin caja, solo el subrayado hairline; el texto es un dato,
 * así que siempre va en mono.
 */
export function InputUnderline(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.inkDim}
      {...props}
      style={[
        {
          fontFamily: fonts.dataRegular,
          fontSize: 14,
          color: colors.ink,
          borderBottomWidth: 1,
          borderBottomColor: colors.hairlineStrong,
          minHeight: 44,
          paddingVertical: 8,
          paddingHorizontal: 2,
        },
        props.style,
      ]}
    />
  );
}
