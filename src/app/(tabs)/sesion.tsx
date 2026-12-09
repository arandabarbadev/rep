import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { GhostButton, PrimaryAction } from '@/components/buttons';
import { BarcodeHistory } from '@/components/barcode-history';
import { DataCells } from '@/components/data-cells';
import { DataText, Label } from '@/components/data-text';
import { ExerciseStrip, type StripItem } from '@/components/exercise-strip';
import { PlateText } from '@/components/plate-text';
import { RestClock } from '@/components/rest-clock';
import { ScreenRoot } from '@/components/screen-root';
import { SetRow, type SetState } from '@/components/set-row';
import { TypeChip } from '@/components/type-chip';
import { getRoutineDetail } from '@/db/repo';
import { planText, setLogHint } from '@/util/plan';
import { useRoutinesStore } from '@/stores/routines';
import type { Exercise } from '@/types';
import { colors } from '@/theme';

type Mode = 'idle' | 'active';

/**
 * Pestaña Sesión (fase 3): las rutinas son REALES (SQLite). Al EMPEZAR, la
 * sesión se construye desde los objetivos de la rutina (el tipo manda el
 * registro). Marcar series y descanso siguen siendo el motor local de demo
 * hasta la fase 4, que trae la sesión persistente y el temporizador real;
 * por eso ANTERIOR y RÉCORD muestran «—» mientras no existan sesiones reales.
 */
export default function SesionScreen() {
  const db = useSQLiteContext();
  const list = useRoutinesStore((s) => s.list);
  const refresh = useRoutinesStore((s) => s.refresh);

  const [mode, setMode] = useState<Mode>('idle');
  const [loose, setLoose] = useState(false);
  const [routineName, setRoutineName] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [exIdx, setExIdx] = useState(0);
  // setsDone[ejercicio][serie] — qué series están marcadas como hechas.
  const [setsDone, setSetsDone] = useState<boolean[][]>([]);
  const [rest, setRest] = useState<number | null>(null);
  const [restLabel, setRestLabel] = useState('');

  useEffect(() => {
    void refresh(db);
  }, [db, refresh]);

  // La primera rutina de la lista queda preseleccionada para EMPEZAR en un toque.
  useEffect(() => {
    if (selectedId === null && list.length > 0) setSelectedId(list[0].id);
  }, [list, selectedId]);

  const exercise = exercises[exIdx] ?? null;
  // Serie en curso = primera sin marcar del ejercicio activo; -1 = ejercicio completo.
  const currentSetIdx = exercise ? (setsDone[exIdx]?.indexOf(false) ?? -1) : -1;
  const exerciseComplete = exercise !== null && currentSetIdx === -1;
  const sessionComplete = exerciseComplete && exIdx >= exercises.length - 1;

  // Cuenta del descanso (fase 3: primer plano). El temporizador real llega en la fase 4.
  useEffect(() => {
    if (rest === null) return;
    if (rest <= 0) {
      setRest(null);
      return;
    }
    const t = setTimeout(() => setRest((s) => (s ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  const startRoutine = async (id: string) => {
    const detail = await getRoutineDetail(db, id);
    if (!detail || detail.items.length === 0) return;
    const exs: Exercise[] = detail.items.map((it) => ({
      id: it.exerciseId,
      name: it.exerciseName,
      type: it.exerciseType,
      equipment: it.exerciseEquipment,
      plan: planText(it),
      setsTarget: it.setsTarget ?? 1,
      setLog: setLogHint(it),
      restSec: it.restSec,
      lastResult: '—',
      record: '—',
      historyHeights: [],
    }));
    setRoutineName(detail.name);
    setLoose(false);
    setExercises(exs);
    setExIdx(0);
    setSetsDone(exs.map((e) => Array.from({ length: e.setsTarget }, () => false)));
    setRest(null);
    setMode('active');
  };

  const startLoose = () => {
    setLoose(true);
    setRoutineName('');
    setExercises([]);
    setExIdx(0);
    setSetsDone([]);
    setRest(null);
    setMode('active');
  };

  const endSession = () => {
    setMode('idle');
    setRest(null);
    setLoose(false);
  };

  const markCurrentSet = () => {
    if (!exercise || currentSetIdx < 0) return;
    setSetsDone((prev) =>
      prev.map((sets, i) =>
        i === exIdx ? sets.map((d, j) => (j === currentSetIdx ? true : d)) : sets,
      ),
    );
    // El descanso arranca salvo en la última serie de la sesión.
    const isLastOfSession = currentSetIdx >= exercise.setsTarget - 1 && exIdx >= exercises.length - 1;
    if (!isLastOfSession) {
      setRest(exercise.restSec);
      setRestLabel(`TRAS SERIE ${currentSetIdx + 1} DE ${exercise.setsTarget}`);
    }
  };

  const onPrimary = () => {
    if (rest !== null) {
      setRest(null);
      return;
    }
    if (!exercise) {
      endSession();
      return;
    }
    if (exerciseComplete) {
      if (sessionComplete) endSession();
      else setExIdx((i) => i + 1);
      return;
    }
    markCurrentSet();
  };

  const primaryLabel =
    rest !== null
      ? exerciseComplete
        ? 'SIGUIENTE EJERCICIO'
        : 'SIGUIENTE SERIE'
      : exercise
        ? exerciseComplete
          ? sessionComplete
            ? 'TERMINAR SESIÓN'
            : 'SIGUIENTE EJERCICIO'
          : `MARCAR SERIE S${currentSetIdx + 1}`
        : 'TERMINAR';

  const stripItems: StripItem[] = exercises.map((e, i) => {
    const doneCount = setsDone[i]?.filter(Boolean).length ?? 0;
    const allDone = setsDone[i]?.every(Boolean) ?? false;
    return {
      id: e.id,
      shortName: e.name,
      done: allDone,
      // El avance de series solo cuenta en el ejercicio en curso.
      progress: i === exIdx && !allDone ? `${doneCount}/${e.setsTarget}` : undefined,
    };
  });

  const jumpTo = (id: string) => {
    const idx = exercises.findIndex((e) => e.id === id);
    if (idx >= 0) {
      setExIdx(idx);
      setRest(null);
    }
  };

  if (mode === 'idle') {
    const noRoutines = list.length === 0;
    return (
      <ScreenRoot focus="ENTRENA" bottomBar={noRoutines ? undefined : (
        <View style={styles.barRow}>
          <PrimaryAction
            label="EMPEZAR"
            onPress={() => selectedId !== null && void startRoutine(selectedId)}
            style={styles.barPrimary}
          />
          <GhostButton label="SESIÓN SUELTA" onPress={startLoose} height={56} />
        </View>
      )}>
        <View style={styles.pageHead}>
          <PlateText size={22} tracking={0.66}>
            Sesión
          </PlateText>
          <Label size={9} tracking={1.62} style={styles.pageCaption}>
            La rutina de hoy, lista para arrancar
          </Label>
        </View>
        {noRoutines ? (
          <View style={styles.empty}>
            <PlateText size={20}>Sin rutinas</PlateText>
            <DataText size={13} dim style={styles.emptyText}>
              Crea tu primera rutina en la pestaña Rutinas: con una basta para empezar a entrenar.
            </DataText>
            <GhostButton label="IR A RUTINAS" onPress={() => router.push('/rutinas')} />
          </View>
        ) : (
          <View style={styles.routineList}>
            {list.map((r) => {
              const selected = r.id === selectedId;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => setSelectedId(r.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Elegir ${r.name}`}
                  style={[styles.routineRow, selected && styles.routineRowOn]}
                >
                  <PlateText size={18} style={styles.routineName}>
                    {r.name}
                  </PlateText>
                  <DataText size={11} weight="semibold" tracking={1.2} dim style={styles.routineMeta}>
                    {`${r.exerciseCount} ${r.exerciseCount === 1 ? 'EJERCICIO' : 'EJERCICIOS'}`}
                  </DataText>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScreenRoot>
    );
  }

  if (!exercise) {
    // Sesión suelta recién nacida: añadir al vuelo llega con la sesión real de la fase 4.
    return (
      <ScreenRoot focus="SESIÓN SUELTA" bottomBar={<PrimaryAction label="TERMINAR" onPress={endSession} />}>
        <View style={styles.loose}>
          <PlateText size={22}>Sesión suelta</PlateText>
          <DataText size={13} dim style={styles.looseText}>
            Entrena sin rutina: la biblioteca ya está cargada (mírala en su pestaña) y con la
            sesión activa real —fase 4— añadirás ejercicios al vuelo durante el entrenamiento.
          </DataText>
        </View>
      </ScreenRoot>
    );
  }

  return (
    <ScreenRoot
      focus={loose ? 'SESIÓN SUELTA' : routineName}
      bottomBar={
        rest !== null ? (
          <View style={styles.barRow}>
            <GhostButton
              label="−15 S"
              onPress={() => setRest((v) => Math.max(15, (v ?? 0) - 15))}
              height={56}
              style={styles.stepBtn}
            />
            <GhostButton
              label="+15 S"
              onPress={() => setRest((v) => Math.min(300, (v ?? 0) + 15))}
              height={56}
              style={styles.stepBtn}
            />
            <PrimaryAction label={primaryLabel} onPress={onPrimary} style={styles.barPrimary} />
          </View>
        ) : (
          <View style={styles.barRow}>
            <PrimaryAction label={primaryLabel} onPress={onPrimary} style={styles.barPrimary} />
            <GhostButton label="TERMINAR" onPress={endSession} height={56} />
          </View>
        )
      }
    >
      {exercises.length > 1 && (
        <View style={styles.stripWrap}>
          <ExerciseStrip items={stripItems} activeId={exercise.id} onSelect={jumpTo} />
        </View>
      )}
      {rest !== null && <RestClock seconds={rest} afterLabel={restLabel} />}
      <View style={styles.exerciseBlock}>
        <View style={styles.exRow}>
          <PlateText size={20} tracking={0.6} numberOfLines={1} style={styles.exName}>
            {exercise.name}
          </PlateText>
          <View style={styles.exChips}>
            <TypeChip type={exercise.type} />
            {exercise.equipment ? (
              <Label size={9} tracking={1.44} style={styles.exEq}>
                {exercise.equipment}
              </Label>
            ) : null}
          </View>
        </View>
        {exercise.historyHeights.length > 0 ? (
          <BarcodeHistory
            heights={exercise.historyHeights}
            label={`VOLUMEN · ÚLTIMAS ${exercise.historyHeights.length}`}
          />
        ) : null}
      </View>
      <View style={styles.dataWrap}>
        <DataCells
          left={{ label: 'ANTERIOR', value: exercise.lastResult }}
          right={{ label: 'RÉCORD', value: exercise.record, accent: colors.work }}
        />
      </View>
      <View style={styles.setsWrap}>
        {Array.from({ length: exercise.setsTarget }, (_, i) => {
          const done = setsDone[exIdx]?.[i] ?? false;
          const state: SetState = done ? 'done' : i === currentSetIdx ? 'current' : 'pending';
          return (
            <SetRow key={i} index={i + 1} log={done || state === 'current' ? exercise.setLog : '—'} state={state} />
          );
        })}
      </View>
    </ScreenRoot>
  );
}

const styles = StyleSheet.create({
  pageHead: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 6,
  },
  pageCaption: {
    marginTop: 2,
  },
  empty: {
    padding: 16,
    gap: 12,
  },
  emptyText: {
    lineHeight: 19,
  },
  routineList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  routineRow: {
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 3,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
  },
  routineRowOn: {
    borderColor: colors.ink,
  },
  routineName: {
    flexShrink: 1,
  },
  routineMeta: {
    textTransform: 'uppercase',
  },
  loose: {
    padding: 16,
    gap: 12,
  },
  looseText: {
    lineHeight: 19,
  },
  barRow: {
    flexDirection: 'row',
    gap: 10,
  },
  barPrimary: {
    flex: 1,
  },
  stepBtn: {
    width: 76,
  },
  stripWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  exerciseBlock: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  exName: {
    flexShrink: 1,
  },
  exChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  exEq: {
    marginTop: 2,
  },
  dataWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    paddingHorizontal: 16,
  },
  setsWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
});
