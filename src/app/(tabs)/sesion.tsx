import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { GhostButton, PrimaryAction } from '@/components/buttons';
import { BarcodeHistory } from '@/components/barcode-history';
import { DataCells } from '@/components/data-cells';
import { DataText, Label } from '@/components/data-text';
import { ExerciseStrip, type StripItem } from '@/components/exercise-strip';
import { InputUnderline } from '@/components/input-underline';
import { PlateText } from '@/components/plate-text';
import { RestClock } from '@/components/rest-clock';
import { ScreenRoot } from '@/components/screen-root';
import { SetPanel } from '@/components/set-panel';
import { SetRow, type SetState } from '@/components/set-row';
import { TypeChip } from '@/components/type-chip';
import { getExerciseStats, type ExerciseStats } from '@/db/repo';
import { hapticTick } from '@/services/feedback';
import { ensureNotificationPermission } from '@/services/rest-timer';
import { syncPendingSessions } from '@/services/sync';
import { fmtSec, planText, setLogHint } from '@/util/plan';
import {
  distanceLabel,
  setLogText,
  weightLabel,
  weightStep,
  type SetValues,
} from '@/util/format';
import { usePickerStore } from '@/stores/picker';
import { useRestStore } from '@/stores/rest';
import { useRoutinesStore } from '@/stores/routines';
import { useSessionStore } from '@/stores/session';
import { useSettingsStore, type Units } from '@/stores/settings';
import type { ExerciseType } from '@/types';
import { colors } from '@/theme';

/** ANTERIOR y RÉCORD en la voz del mundo, según la materia del ejercicio. */
function statsLabels(
  stats: ExerciseStats | null,
  type: ExerciseType,
  units: Units,
): { last: string; record: string } {
  if (!stats) return { last: '—', record: '—' };
  switch (type) {
    case 'fuerza':
    case 'calistenia':
      return {
        last: stats.last ? setLogText(stats.last, type, units) : '—',
        record: stats.record ? setLogText(stats.record, type, units) : '—',
      };
    case 'cardio':
      return {
        last: stats.last ? setLogText(stats.last, type, units) : '—',
        record: stats.record?.distanceM ? distanceLabel(stats.record.distanceM) : '—',
      };
    case 'combate':
      return {
        last: stats.lastCombat
          ? `${stats.lastCombat.rounds} RONDAS × ${fmtSec(stats.lastCombat.roundSec)}`
          : '—',
        record: stats.recordRounds > 0 ? `${stats.recordRounds} RONDAS` : '—',
      };
    case 'movilidad':
      return {
        last: stats.last?.durationSec ? fmtSec(stats.last.durationSec) : '—',
        record: stats.record?.durationSec ? fmtSec(stats.record.durationSec) : '—',
      };
  }
}

/**
 * Pestaña Sesión (fase 4): la sesión es REAL — vive en SQLite desde el primer
 * EMPEZAR, cada serie marcada escribe en session_sets y cerrar la app a mitad
 * de entrenamiento no pierde nada (se recupera al volver). El descanso avisa
 * con háptica + notificación local programada al sistema (pliego), y la sesión
 * de audio ya está en modo mezcla: Spotify sigue sonando siempre.
 */
export default function SesionScreen() {
  const db = useSQLiteContext();
  const list = useRoutinesStore((s) => s.list);
  const refreshRoutines = useRoutinesStore((s) => s.refresh);
  const units = useSettingsStore((s) => s.units);

  const active = useSessionStore((s) => s.active);
  const currentEntryId = useSessionStore((s) => s.currentEntryId);
  const startSession = useSessionStore((s) => s.start);
  const addExercise = useSessionStore((s) => s.addExercise);
  const setCurrent = useSessionStore((s) => s.setCurrent);
  const markSet = useSessionStore((s) => s.markSet);
  const undoLast = useSessionStore((s) => s.undoLast);
  const saveEntryNote = useSessionStore((s) => s.saveEntryNote);
  const saveNotes = useSessionStore((s) => s.saveNotes);
  const finish = useSessionStore((s) => s.finish);
  const discard = useSessionStore((s) => s.discard);

  const restRunning = useRestStore((s) => s.running);
  const restEndsAt = useRestStore((s) => s.endsAt);
  const restLabel = useRestStore((s) => s.label);
  const restStart = useRestStore((s) => s.start);
  const restAdjust = useRestStore((s) => s.adjust);
  const restStop = useRestStore((s) => s.stop);

  const picked = usePickerStore((s) => s.picked);
  const pickedDest = usePickerStore((s) => s.dest);

  const [selectedRoutine, setSelectedRoutine] = useState<string | null>(null);
  const [stats, setStats] = useState<ExerciseStats | null>(null);
  const [noteEditing, setNoteEditing] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [finishNotes, setFinishNotes] = useState('');
  // Fuerza el repintado del reloj: el resto es tiempo, no estado.
  const [, tick] = useState(0);

  useEffect(() => {
    void refreshRoutines(db);
  }, [db, refreshRoutines]);

  // La primera rutina queda preseleccionada para EMPEZAR en un toque.
  useEffect(() => {
    if (selectedRoutine === null && list.length > 0) setSelectedRoutine(list[0].id);
  }, [list, selectedRoutine]);

  // Ejercicio elegido en el selector PARA LA SESIÓN: se añade al vuelo.
  useEffect(() => {
    if (!picked || pickedDest !== 'session') return;
    usePickerStore.getState().consume();
    void addExercise(db, picked.id);
  });

  const entry = useMemo(() => {
    if (!active) return null;
    return active.entries.find((e) => e.id === currentEntryId) ?? active.entries[0] ?? null;
  }, [active, currentEntryId]);

  // ANTERIOR (excluyendo hoy) y RÉCORD (global, en vivo) del ejercicio en el directo.
  useEffect(() => {
    if (!entry || !active) {
      setStats(null);
      return;
    }
    let alive = true;
    void getExerciseStats(db, entry.exerciseId, entry.type, active.id).then((s) => {
      if (alive) setStats(s);
    });
    return () => {
      alive = false;
    };
  }, [db, active?.id, entry?.id, entry?.sets.length]);

  // La cuenta del reloj vive del endsAt del store de descanso.
  useEffect(() => {
    if (!restRunning) return;
    const t = setInterval(() => tick((x) => x + 1), 500);
    return () => clearInterval(t);
  }, [restRunning]);

  const restRemaining = restRunning ? Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000)) : 0;
  useEffect(() => {
    if (restRunning && restRemaining <= 0) void useRestStore.getState().resolveEnd();
  }, [restRunning, restRemaining]);

  /* ------- flujo de la sesión ------- */

  const start = async (routineId: string | null) => {
    await startSession(db, routineId);
    // El permiso de notificaciones se pide aquí, tranquilo, antes del primer descanso
    // (Android 13 exige canal creado antes del diálogo).
    void ensureNotificationPermission();
    setFinishing(false);
  };

  const targetSets = entry?.setsTarget ?? 1;
  const doneSets = entry?.sets.length ?? 0;
  const entryComplete = entry !== null && doneSets >= targetSets;
  const isLastEntry =
    entry !== null && active !== null && active.entries.length > 0
      ? entry.id === active.entries[active.entries.length - 1].id
      : false;

  const prefill: SetValues | null = useMemo(() => {
    if (!entry) return null;
    const own = entry.sets[entry.sets.length - 1];
    if (own) {
      return {
        weightKg: own.weightKg,
        reps: own.reps,
        rpe: null,
        durationSec: own.durationSec,
        distanceM: own.distanceM,
      };
    }
    if (stats?.last) {
      return {
        weightKg: stats.last.weightKg,
        reps: stats.last.reps,
        rpe: null,
        durationSec: stats.last.durationSec,
        distanceM: stats.last.distanceM,
      };
    }
    return null;
    // El objeto cambia solo cuando hay serie nueva o cambia el directo.
  }, [entry?.id, entry?.sets.length, stats]);

  const markLabel = useMemo(() => {
    if (!entry) return 'MARCAR SERIE';
    switch (entry.type) {
      case 'combate':
        return 'MARCAR RONDA';
      case 'cardio':
      case 'movilidad':
        return 'REGISTRAR';
      default:
        return 'MARCAR SERIE';
    }
  }, [entry?.type]);

  const onLog = async (input: SetValues) => {
    if (!entry || !active) return;
    hapticTick();
    await markSet(db, entry.id, input);
    const justDone = doneSets + 1;
    const lastOfSession = justDone >= targetSets && isLastEntry;
    if (lastOfSession || entry.restSec <= 0) {
      // Sin descanso nuevo: el que corría hay que apagarlo (y cancelar su aviso).
      void restStop();
      return;
    }
    const unit = entry.type === 'combate' ? 'RONDA' : 'SERIE';
    void restStart(
      entry.restSec,
      `TRAS ${unit} ${justDone} DE ${targetSets}`,
      entry.name,
    );
  };

  const undo = async () => {
    if (!entry) return;
    await undoLast(db, entry.id);
    void restStop();
  };

  const advance = () => {
    if (!active || !entry) return;
    const idx = active.entries.findIndex((e) => e.id === entry.id);
    const next = active.entries[idx + 1];
    if (next) setCurrent(next.id);
  };

  const saveNote = async () => {
    if (!entry) return;
    await saveEntryNote(db, entry.id, noteDraft);
    setNoteEditing(false);
  };

  const endSession = async () => {
    if (!active) return;
    // Una sesión sin ninguna serie no es historia: se descarta (avisado en el panel).
    const anySets = active.entries.some((e) => e.sets.length > 0);
    if (anySets) {
      await saveNotes(db, finishNotes);
      await finish(db);
      // Una sesión terminada = su UNA escritura a Firestore (si hay cuenta);
      // sin red queda en cola — la UI nunca espera esto (pliego).
      void syncPendingSessions(db);
    } else {
      await discard(db);
    }
    await restStop();
    setFinishing(false);
    setFinishNotes('');
    setNoteEditing(false);
  };

  const discardSession = () => {
    Alert.alert('¿Descartar sesión?', 'Lo registrado hoy se borra de la base de datos.', [
      { text: 'Quedarse', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          void discard(db);
          void restStop();
          setFinishing(false);
          setFinishNotes('');
        },
      },
    ]);
  };

  /* ------- vistas ------- */

  if (!active) {
    /* ---- Sin entrenamiento en curso: elegir y empezar (shape, fase 1) ---- */
    const noRoutines = list.length === 0;
    return (
      <ScreenRoot focus="ENTRENA" bottomBar={noRoutines ? undefined : (
        <View style={styles.barRow}>
          <PrimaryAction
            label="EMPEZAR"
            onPress={() => selectedRoutine !== null && void start(selectedRoutine)}
            style={styles.barPrimary}
          />
          <GhostButton label="SESIÓN SUELTA" onPress={() => void start(null)} height={56} />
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
              const selected = r.id === selectedRoutine;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => setSelectedRoutine(r.id)}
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

  const stripItems: StripItem[] = active.entries.map((e) => {
    const done = e.sets.length >= (e.setsTarget ?? 1);
    return {
      id: e.id,
      shortName: e.name,
      done,
      progress: e.id === entry?.id && !done ? `${e.sets.length}/${e.setsTarget ?? 1}` : undefined,
    };
  });

  /* ---- Sesión suelta recién nacida: el vacío enseña el mecanismo ---- */
  if (!entry) {
    return (
      <ScreenRoot
        focus="SESIÓN SUELTA"
        bottomBar={
          <View style={styles.barRow}>
            <PrimaryAction
              label="+ EJERCICIO"
              onPress={() => router.push('/selector?dest=session')}
              style={styles.barPrimary}
            />
            <GhostButton label="TERMINAR" onPress={() => setFinishing(true)} height={56} />
          </View>
        }
      >
        <View style={styles.loose}>
          <PlateText size={22}>Sesión suelta</PlateText>
          <DataText size={13} dim style={styles.looseText}>
            Entrena sin rutina: añade ejercicios al vuelo desde la biblioteca y regístralos igual
            que en una rutina.
          </DataText>
        </View>
      </ScreenRoot>
    );
  }

  const labels = statsLabels(stats, entry.type, units);
  const suggestion =
    entryComplete && (entry.type === 'fuerza' || entry.type === 'calistenia') && entry.repsTarget !== null
      ? (() => {
          const allTargetMet = entry.sets.every((s) => (s.reps ?? 0) >= (entry.repsTarget ?? 0));
          const weights = entry.sets.map((s) => s.weightKg ?? 0);
          const maxW = weights.length > 0 ? Math.max(...weights) : 0;
          if (allTargetMet && maxW > 0) {
            return `SUBIR A ${weightLabel(maxW + weightStep(units), units)}`;
          }
          return null;
        })()
      : null;

  const currentSetIdx = entryComplete ? -1 : doneSets;
  // ¿Hay algo que guardar? Sin series no hay historia: el panel lo dice claro.
  const anySetsLogged = active.entries.some((e) => e.sets.length > 0);

  const bottomBar = finishing ? (
    <View style={styles.endPanel}>
      <Label size={9} tracking={1.62}>
        Notas de la sesión
      </Label>
      <InputUnderline
        placeholder="Cómo ha ido, qué subir la próxima…"
        value={finishNotes}
        onChangeText={setFinishNotes}
        maxLength={280}
        accessibilityLabel="Notas de la sesión"
      />
      {!anySetsLogged ? (
        // Estado de error del mundo: hairline rojo + texto del problema en tinta (DESIGN.md).
        <View style={styles.endWarn}>
          <DataText size={12}>
            Nada registrado: la sesión se descartará.
          </DataText>
        </View>
      ) : null}
      <View style={styles.barRow}>
        <GhostButton label="SEGUIR" onPress={() => setFinishing(false)} height={56} style={styles.barPrimary} />
        {/* Con datos, DESCARTAR pide confirmación; vacía, el plato CERRAR ya lo
            hace avisado — dos botones para lo mismo es ruido en el momento frágil. */}
        {anySetsLogged ? (
          <GhostButton label="DESCARTAR" onPress={discardSession} height={56} style={styles.barPrimary} />
        ) : null}
      </View>
      <PrimaryAction
        label={anySetsLogged ? 'GUARDAR Y TERMINAR' : 'CERRAR SESIÓN'}
        onPress={() => void endSession()}
      />
    </View>
  ) : restRunning ? (
    <View style={styles.barRow}>
      <GhostButton
        label="−15 S"
        onPress={() => void restAdjust(-15, entry.name)}
        height={56}
        style={styles.stepBtn}
      />
      <GhostButton
        label="+15 S"
        onPress={() => void restAdjust(15, entry.name)}
        height={56}
        style={styles.stepBtn}
      />
      {/* El plato del descanso (contrato del surface brief): la acción siguiente
          es el ÚNICO blanco, al pulgar, y detiene el descanso. */}
      <PrimaryAction
        label={entry.type === 'combate' ? 'SIGUIENTE RONDA' : 'SIGUIENTE SERIE'}
        onPress={() => void restStop()}
        style={styles.barPrimary}
      />
    </View>
  ) : entryComplete ? (
    <View style={styles.barRow}>
      {isLastEntry ? (
        <PrimaryAction label="TERMINAR SESIÓN" onPress={() => setFinishing(true)} style={styles.barPrimary} />
      ) : (
        <PrimaryAction label="SIGUIENTE EJERCICIO" onPress={advance} style={styles.barPrimary} />
      )}
      <GhostButton label="+ EJERCICIO" onPress={() => router.push('/selector?dest=session')} height={56} />
    </View>
  ) : (
    <View style={styles.barRow}>
      <GhostButton label="+ EJERCICIO" onPress={() => router.push('/selector?dest=session')} height={56} style={styles.barPrimary} />
      <GhostButton label="TERMINAR" onPress={() => setFinishing(true)} height={56} />
    </View>
  );

  return (
    <ScreenRoot
      focus={active.routineName ?? 'SESIÓN SUELTA'}
      bottomBar={bottomBar}
    >
      {active.entries.length > 1 && (
        <View style={styles.stripWrap}>
          <ExerciseStrip items={stripItems} activeId={entry.id} onSelect={setCurrent} />
        </View>
      )}
      {restRunning && <RestClock seconds={restRemaining} afterLabel={restLabel} />}
      <View style={styles.exerciseBlock}>
        <View style={styles.exRow}>
          <PlateText size={20} tracking={0.6} numberOfLines={1} style={styles.exName}>
            {entry.name}
          </PlateText>
          <View style={styles.exChips}>
            <TypeChip type={entry.type} />
            {entry.equipment ? (
              <Label size={9} tracking={1.44} style={styles.exEq}>
                {entry.equipment}
              </Label>
            ) : null}
          </View>
        </View>
        <DataText size={11} weight="semibold" tracking={1.2} dim style={styles.exPlan}>
          {planText(entry)}
        </DataText>
        {/* Nota del ejercicio (pliego): visible siempre, edición inline. */}
        {noteEditing ? (
          <View style={styles.noteEdit}>
            <InputUnderline
              placeholder="Cómo se siente, ajustes de hoy…"
              value={noteDraft}
              onChangeText={setNoteDraft}
              onSubmitEditing={() => void saveNote()}
              maxLength={280}
              accessibilityLabel="Nota del ejercicio"
              autoFocus
            />
            <GhostButton label="GUARDAR NOTA" onPress={() => void saveNote()} height={44} />
          </View>
        ) : (
          <Pressable
            onPress={() => {
              setNoteDraft(entry.note ?? '');
              setNoteEditing(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Nota del ejercicio"
            style={styles.noteToggle}
          >
            {entry.note ? (
              <DataText size={12} dim style={styles.noteText}>
                {`NOTA · ${entry.note}`}
              </DataText>
            ) : (
              <Label size={9} tracking={1.44} color={colors.inkOff}>
                + NOTA
              </Label>
            )}
          </Pressable>
        )}
      </View>
      <View style={styles.dataWrap}>
        <DataCells
          left={{ label: 'ANTERIOR', value: labels.last }}
          right={{ label: 'RÉCORD', value: labels.record, accent: colors.work }}
        />
      </View>
      {stats && stats.volumeHistory.length > 1 ? (
        <View style={styles.barcodeWrap}>
          <BarcodeHistory
            heights={stats.volumeHistory}
            label={`VOLUMEN · ÚLTIMAS ${stats.volumeHistory.length}`}
          />
        </View>
      ) : null}
      <View style={styles.setsWrap}>
        {Array.from({ length: Math.max(targetSets, doneSets) }, (_, i) => {
          const logged = entry.sets[i];
          const state: SetState = logged
            ? 'done'
            : i === currentSetIdx
              ? 'current'
              : 'pending';
          const log = logged
            ? setLogText(logged, entry.type, units)
            : state === 'current'
              ? setLogHint(entry)
              : '—';
          return (
            <SetRow
              key={logged?.id ?? `pending-${i}`}
              index={i + 1}
              log={log}
              state={state}
              unit={entry.type === 'combate' ? 'ronda' : 'serie'}
            />
          );
        })}
      </View>
      {doneSets > 0 && !entryComplete ? (
        <View style={styles.undoWrap}>
          <GhostButton
            label={
              entry.type === 'combate'
                ? `DESHACER RONDA ${doneSets}`
                : `DESHACER S${doneSets}`
            }
            onPress={() => void undo()}
            height={44}
          />
        </View>
      ) : null}
      {suggestion ? (
        <View style={styles.suggestion}>
          <Label size={9} tracking={1.62}>
            Sugerencia de progresión
          </Label>
          <DataText size={15} weight="bold" style={styles.suggestionValue}>
            {suggestion}
          </DataText>
        </View>
      ) : null}
      {!entryComplete && (
        <SetPanel
          type={entry.type}
          units={units}
          prefill={prefill}
          targetReps={entry.repsTarget}
          targetDurationSec={entry.durationSecTarget}
          markLabel={markLabel}
          onLog={(input) => void onLog(input)}
        />
      )}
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
    gap: 6,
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
  exPlan: {
    textTransform: 'uppercase',
  },
  noteToggle: {
    minHeight: 32,
    justifyContent: 'center',
  },
  noteText: {
    lineHeight: 17,
  },
  noteEdit: {
    gap: 8,
  },
  dataWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    paddingHorizontal: 16,
  },
  barcodeWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  setsWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  undoWrap: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  suggestion: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
  },
  suggestionValue: {
    textTransform: 'uppercase',
  },
  endPanel: {
    gap: 10,
  },
  endWarn: {
    borderLeftWidth: 2,
    borderLeftColor: colors.work,
    paddingLeft: 10,
  },
});
