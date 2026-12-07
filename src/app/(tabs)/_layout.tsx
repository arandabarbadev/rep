import { StyleSheet, Text, View, type ColorValue } from 'react-native';
import { Tabs } from 'expo-router';

import { colors, fonts } from '@/theme';

/**
 * Marca de pestaña: mono versalita con la raya azul superior en la activa —
 * el mismo «momento en vivo» de la serie en curso y del descanso.
 * Cinco destinos: Sesión · Rutinas · Biblioteca · Historial · Ajustes.
 */
function TabLabel({
  color,
  focused,
  children,
}: {
  color: ColorValue;
  focused: boolean;
  children: string;
}) {
  return (
    <View style={[styles.mark, focused && styles.markOn]}>
      <Text style={[styles.label, { color }]} numberOfLines={1}>
        {children}
      </Text>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkDim,
        tabBarStyle: {
          backgroundColor: colors.ground,
          borderTopWidth: 1,
          borderTopColor: colors.hairline,
          height: 60,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen
        name="sesion"
        options={{ tabBarLabel: ({ color, focused }) => <TabLabel color={color} focused={focused}>Sesión</TabLabel> }}
      />
      <Tabs.Screen
        name="rutinas"
        options={{ tabBarLabel: ({ color, focused }) => <TabLabel color={color} focused={focused}>Rutinas</TabLabel> }}
      />
      <Tabs.Screen
        name="biblioteca"
        options={{ tabBarLabel: ({ color, focused }) => <TabLabel color={color} focused={focused}>Biblioteca</TabLabel> }}
      />
      <Tabs.Screen
        name="historial"
        options={{ tabBarLabel: ({ color, focused }) => <TabLabel color={color} focused={focused}>Historial</TabLabel> }}
      />
      <Tabs.Screen
        name="ajustes"
        options={{ tabBarLabel: ({ color, focused }) => <TabLabel color={color} focused={focused}>Ajustes</TabLabel> }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  mark: {
    borderTopWidth: 2,
    borderTopColor: 'transparent',
    paddingTop: 8,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  markOn: {
    borderTopColor: colors.rest,
  },
  label: {
    fontFamily: fonts.dataRegular,
    fontSize: 10,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
