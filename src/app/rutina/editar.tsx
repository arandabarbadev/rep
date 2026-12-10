import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { GhostButton, PrimaryAction } from '@/components/buttons';
import { DataText, Label } from '@/components/data-text';
import { InputUnderline } from '@/components/input-underline';
import { PlateText } from '@/components/plate-text';
import { Stepper } from '@/components/stepper';
import { TypeChip } from '@/components/type-chip';
import { createRoutine, getRoutineDetail, updateRoutine } from '@/db/repo';
import { usePickerStore } from '@/stores/picker';
import { useRoutinesStore } from '@/stores/routines';
import { defaultTarget, fmtSec, planText, type PlanTarget } from '@/util/plan';
import { colors } from '@/theme';

interface EditorItem {
  exerciseId: string;
  name: string;
  type: PlanTarget['type'];
  equipment: string | null;
  target: PlanTarget;
}

/**
 * Editor de rutina (fase 3): nombre, ejercicios en orden con objetivo por
 * ejercicio (steppers ±, sin teclado — el registro rápido es tocar) y alta desde
 * la biblioteca vía /selector. Crea nueva o edita la existente (param id).
 */
export default function RutinaEditorScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const refresh = useRoutinesStore((s) => s.refresh);
  const [name, setName] = useState('');
  const [items, setItems] = useState<EditorItem[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);

  // Salir con cambios sin guardar pregunta antes de descartar (decisión del
  // autor, fase 3). usePreventRemove es el hook oficial de Expo Router SDK 58:
  // cubre el back nativo, el gesto de Apple y el botón de la cabecera.
  usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert('¿Descartar cambios?', 'Salir sin guardar pierde lo editado.', [
      { text: 'Quedarse', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          setDirty(false);
          repeat();
        },
      },
    ]);
  });

  // Cargar la rutina existente una sola vez.
  useEffect(() => {
    if (!id) return;
    void (async () => {
      const detail = await getRoutineDetail(db, id);
      if (!detail) return;
      setName(detail.name);
      setItems(
        detail.items.map((it) => ({
          exerciseId: it.exerciseId,
          name: it.exerciseName,
          type: it.exerciseType,
          equipment: it.exerciseEquipment,
          target: {
            type: it.exerciseType,
            setsTarget: it.setsTarget,
            repsTarget: it.repsTarget,
            durationSecTarget: it.durationSecTarget,
            restSec: it.restSec,
          },
        })),
      );
      setDirty(false);
    })();
  }, [db, id]);

  // Ejercicio que vuelve del selector (si lo pidió el editor): se añade con su
  // objetivo por defecto y se selecciona.
  const picked = usePickerStore((s) => s.picked);
  const pickedDest = usePickerStore((s) => s.dest);
  useEffect(() => {
    if (!picked || pickedDest !== 'editor') return;
    usePickerStore.getState().consume();
    setItems((prev) => [
      ...prev,
      {
        exerciseId: picked.id,
        name: picked.name,
        type: picked.type,
        equipment: picked.equipment,
        target: defaultTarget(picked.type),
      },
    ]);
    setSelected(items.length);
    setDirty(true);
  });

  const patchTarget = (idx: number, patch: Partial<PlanTarget>) => {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, target: { ...it.target, ...patch } } : it)),
    );
    setDirty(true);
  };

  const removeSelected = () => {
    if (selected === null) return;
    setItems((prev) => prev.filter((_, i) => i !== selected));
    setSelected(null);
    setDirty(true);
  };

  const save = async () => {
    const n = name.trim();
    if (!n) {
      Alert.alert('Falta el nombre', 'Ponle un nombre a la rutina.');
      return;
    }
    if (items.length === 0) {
      Alert.alert('Sin ejercicios', 'Añade al menos un ejercicio desde la biblioteca.');
      return;
    }
    const input = items.map((it) => ({ exerciseId: it.exerciseId, ...it.target }));
    if (id) await updateRoutine(db, id, n, input);
    else await createRoutine(db, n, input);
    setDirty(false);
    await refresh(db);
    router.back();
  };

  const sel = selected !== null ? items[selected] : null;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: id ? 'Editar rutina' : 'Nueva rutina' }} />
      <Pressable
        style={styles.scroll}
        onPress={() => setSelected(null)}
        accessible={false}
      >
        <View style={styles.head}>
          <Label size={9} tracking={1.62}>
            Nombre
          </Label>
          <InputUnderline
            placeholder="Tren superior — A"
            value={name}
            onChangeText={(v) => {
              setName(v);
              setDirty(true);
            }}
            maxLength={60}
            accessibilityLabel="Nombre de la rutina"
          />
        </View>
        {items.length === 0 ? (
          <View style={styles.empty}>
            <DataText size={13} dim style={styles.emptyText}>
              Sin ejercicios todavía. Añade el primero desde la biblioteca con el botón de
              abajo; luego toca cada ejercicio para fijar su objetivo.
            </DataText>
          </View>
        ) : (
          <View style={styles.list}>
            {items.map((it, i) => {
              const last = i === items.length - 1;
              const on = i === selected;
              return (
                <Pressable
                  key={`${it.exerciseId}-${i}`}
                  onPress={() => setSelected(on ? null : i)}
                  accessibilityRole="button"
                  accessibilityLabel={`Objetivo de ${it.name}`}
                  style={[styles.row, last && styles.rowLast, on && styles.rowOn]}
                >
                  <View style={styles.rowHead}>
                    <DataText size={12} weight="semibold" dim>
                      {String(i + 1).padStart(2, '0')}
                    </DataText>
                    <PlateText size={16} style={styles.rowName}>
                      {it.name}
                    </PlateText>
                    <TypeChip type={it.type} />
                  </View>
                  {/* El plan visible en cada fila (critique P1): leer la rutina
                      entera no debe exigir tocarla fila a fila. */}
                  <DataText size={12} dim style={styles.plan}>
                    {planText(it.target)}
                  </DataText>
                </Pressable>
              );
            })}
          </View>
        )}
      </Pressable>
      {/* El back con cambios sin guardar pregunta antes de descartar (decisión
          del autor, fase 3). El botón nativo de back pasa por aquí igual. */}
      {sel ? (
        <View style={styles.panel}>
          <View style={styles.panelHead}>
            <Label size={9} tracking={1.62} style={styles.panelName} numberOfLines={1}>
              {`OBJETIVO — ${sel.name}`}
            </Label>
            <GhostButton label="QUITAR" onPress={removeSelected} height={44} />
          </View>
          <TargetSteppers item={sel} onPatch={(patch) => patchTarget(selected!, patch)} />
        </View>
      ) : null}
      <View style={styles.bottomBar}>
        <GhostButton
          label="+ EJERCICIO"
          onPress={() => router.push('/selector')}
          height={56}
          style={styles.barBtn}
        />
        <PrimaryAction label="GUARDAR" onPress={() => void save()} style={styles.barBtn} />
      </View>
    </View>
  );
}

/** Los steppers que corresponden según el tipo: el tipo manda (pliego). */
function TargetSteppers({
  item,
  onPatch,
}: {
  item: EditorItem;
  onPatch: (patch: Partial<PlanTarget>) => void;
}) {
  const t = item.target;
  switch (t.type) {
    case 'fuerza':
    case 'calistenia':
      return (
        <>
          <Stepper
            label="Series"
            value={t.setsTarget ?? 3}
            min={1}
            max={10}
            step={1}
            onChange={(v) => onPatch({ setsTarget: v })}
          />
          <Stepper
            label="Repeticiones"
            value={t.repsTarget ?? 8}
            min={1}
            max={30}
            step={1}
            onChange={(v) => onPatch({ repsTarget: v })}
          />
          <Stepper
            label="Descanso"
            value={t.restSec}
            min={0}
            max={300}
            step={15}
            onChange={(v) => onPatch({ restSec: v })}
            format={fmtSec}
          />
        </>
      );
    case 'cardio':
      return (
        <Stepper
          label="Duración"
          value={Math.round((t.durationSecTarget ?? 1800) / 60)}
          min={5}
          max={120}
          step={5}
          onChange={(v) => onPatch({ durationSecTarget: v * 60, setsTarget: 1 })}
          format={(v) => `${v} MIN`}
        />
      );
    case 'movilidad':
      return (
        <>
          <Stepper
            label="Series"
            value={t.setsTarget ?? 1}
            min={1}
            max={10}
            step={1}
            onChange={(v) => onPatch({ setsTarget: v })}
          />
          <Stepper
            label="Duración"
            value={t.durationSecTarget ?? 45}
            min={15}
            max={300}
            step={15}
            onChange={(v) => onPatch({ durationSecTarget: v })}
            format={fmtSec}
          />
        </>
      );
    case 'combate':
      return (
        <>
          <Stepper
            label="Rondas"
            value={t.setsTarget ?? 5}
            min={1}
            max={12}
            step={1}
            onChange={(v) => onPatch({ setsTarget: v })}
          />
          <Stepper
            label="Duración de ronda"
            value={t.durationSecTarget ?? 180}
            min={60}
            max={360}
            step={30}
            onChange={(v) => onPatch({ durationSecTarget: v })}
            format={fmtSec}
          />
          <Stepper
            label="Descanso"
            value={t.restSec}
            min={15}
            max={180}
            step={15}
            onChange={(v) => onPatch({ restSec: v })}
            format={fmtSec}
          />
        </>
      );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  scroll: {
    flex: 1,
  },
  head: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  empty: {
    padding: 16,
  },
  emptyText: {
    lineHeight: 19,
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowLast: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  rowOn: {
    borderLeftWidth: 2,
    borderLeftColor: colors.rest,
    backgroundColor: colors.panel,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowName: {
    flex: 1,
    flexShrink: 1,
  },
  plan: {
    marginTop: 6,
    textTransform: 'uppercase',
  },
  panel: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    backgroundColor: colors.panel,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
  },
  panelHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  panelName: {
    flexShrink: 1,
  },
  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    flexDirection: 'row',
    gap: 10,
    padding: 16,
  },
  barBtn: {
    flex: 1,
  },
});
