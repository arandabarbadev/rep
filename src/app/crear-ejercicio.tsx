import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { PrimaryAction } from '@/components/buttons';
import { DataText, Label } from '@/components/data-text';
import { InputUnderline } from '@/components/input-underline';
import { createOwnExercise } from '@/db/repo';
import { useLibraryStore } from '@/stores/library';
import { REGISTRO_POR_TIPO } from '@/util/plan';
import { EXERCISE_TYPES, type ExerciseType } from '@/types';
import { colors } from '@/theme';

/**
 * Ejercicio propio (pliego, fase 3): nombre libre y ELECCIÓN del tipo de
 * registro — el tipo manda qué se registra al entrenarlo.
 */
export default function CrearEjercicioScreen() {
  const db = useSQLiteContext();
  const [name, setName] = useState('');
  const [type, setType] = useState<ExerciseType>('fuerza');
  const [muscleGroup, setMuscleGroup] = useState('');
  const [equipment, setEquipment] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    const n = name.trim();
    if (!n) return;
    setSaving(true);
    const id = await createOwnExercise(db, {
      name: n,
      type,
      muscleGroup: muscleGroup.trim() || null,
      equipment: equipment.trim() || null,
    });
    await useLibraryStore.getState().reload(db);
    setSaving(false);
    router.replace(`/ejercicio/${id}`);
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: 'Nuevo ejercicio' }} />
      <View style={styles.body}>
        <View style={styles.field}>
          <Label size={9} tracking={1.62}>
            Nombre
          </Label>
          <InputUnderline
            placeholder="Mi ejercicio"
            value={name}
            onChangeText={setName}
            maxLength={60}
            accessibilityLabel="Nombre del ejercicio"
          />
        </View>
        <View style={styles.field}>
          <Label size={9} tracking={1.62} style={styles.fieldLabel}>
            Tipo de registro
          </Label>
          <View style={styles.chips}>
            {EXERCISE_TYPES.map((t) => {
              const on = t === type;
              return (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  accessibilityRole="button"
                  accessibilityLabel={`Tipo ${t}`}
                  style={[styles.chip, on && styles.chipOn]}
                >
                  <DataText
                    size={10}
                    weight="semibold"
                    tracking={0.8}
                    color={on ? colors.ink : colors.inkDim}
                    style={styles.chipText}
                  >
                    {t}
                  </DataText>
                </Pressable>
              );
            })}
          </View>
          <DataText size={11} weight="light" dim style={styles.hint}>
            {`SE REGISTRARÁ: ${REGISTRO_POR_TIPO[type]}`}
          </DataText>
        </View>
        <View style={styles.field}>
          <Label size={9} tracking={1.62}>
            Grupo muscular (opcional)
          </Label>
          <InputUnderline
            placeholder="Pecho, dorsal, cuerpo completo…"
            value={muscleGroup}
            onChangeText={setMuscleGroup}
            maxLength={40}
            accessibilityLabel="Grupo muscular"
          />
        </View>
        <View style={styles.field}>
          <Label size={9} tracking={1.62}>
            Equipamiento (opcional)
          </Label>
          <InputUnderline
            placeholder="Barra, mancuernas, nada…"
            value={equipment}
            onChangeText={setEquipment}
            maxLength={40}
            accessibilityLabel="Equipamiento"
          />
        </View>
      </View>
      <View style={styles.bottomBar}>
        <PrimaryAction label="GUARDAR" onPress={() => void save()} disabled={saving} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  field: {
    marginBottom: 20,
    gap: 8,
  },
  fieldLabel: {
    marginBottom: 2,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: 3,
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  chipOn: {
    borderColor: colors.ink,
  },
  chipText: {
    textTransform: 'uppercase',
  },
  hint: {
    letterSpacing: 0.8,
  },
  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    padding: 16,
  },
});
