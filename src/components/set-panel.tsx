import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PrimaryAction } from '@/components/buttons';
import { DataText, Label } from '@/components/data-text';
import { NumericKeypad } from '@/components/numeric-keypad';
import { Stepper } from '@/components/stepper';
import { fmtSec } from '@/util/plan';
import {
  fmtNum,
  paceLabel,
  weightStep,
  type SetValues,
} from '@/util/format';
import type { ExerciseType, Units } from '@/types';
import { colors } from '@/theme';

interface Props {
  type: ExerciseType;
  units: Units;
  /** Prellenado del registro rápido: la última serie registrada de este ejercicio. */
  prefill: SetValues | null;
  /** Objetivo congelado del ejercicio en esta sesión. */
  targetReps: number | null;
  targetDurationSec: number | null;
  /** Etiqueta del plato según el tipo: MARCAR SERIE / MARCAR RONDA / REGISTRAR. */
  markLabel: string;
  onLog: (input: SetValues) => void;
}

type KeypadFor = 'weight' | 'reps' | 'duration' | 'distance' | 'rpe' | null;

/**
 * Panel de registro de la serie en curso — EL MECANISMO CENTRAL de la sesión
 * activa. El tipo manda (pliego): decide qué steppers se ven. Todo prellenado
 * con la sesión anterior (registro rápido); marcar la serie está a un toque.
 */
export function SetPanel({ type, units, prefill, targetReps, targetDurationSec, markLabel, onLog }: Props) {
  const [weightKg, setWeightKg] = useState<number>(prefill?.weightKg ?? 0);
  const [reps, setReps] = useState<number>(prefill?.reps ?? targetReps ?? 8);
  const [rpe, setRpe] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(
    prefill?.durationSec ?? targetDurationSec ?? 60,
  );
  const [distanceKm, setDistanceKm] = useState<number>(
    prefill?.distanceM !== null && prefill?.distanceM !== undefined ? prefill.distanceM / 1000 : 0,
  );
  const [keypadFor, setKeypadFor] = useState<KeypadFor>(null);

  // El prellenado se recalcula si cambia el ejercicio en el directo.
  useEffect(() => {
    setWeightKg(prefill?.weightKg ?? 0);
    setReps(prefill?.reps ?? targetReps ?? 8);
    setRpe(0);
    setDurationSec(prefill?.durationSec ?? targetDurationSec ?? 60);
    setDistanceKm(
      prefill?.distanceM !== null && prefill?.distanceM !== undefined ? prefill.distanceM / 1000 : 0,
    );
    setKeypadFor(null);
  }, [prefill, targetReps, targetDurationSec]);

  const step = weightStep(units);
  const pace = paceLabel(durationSec, distanceKm * 1000);

  const log = () => {
    switch (type) {
      case 'fuerza':
      case 'calistenia':
        onLog({ weightKg: weightKg > 0 ? weightKg : null, reps, rpe: rpe > 0 ? rpe : null });
        break;
      case 'cardio':
        onLog({
          durationSec,
          distanceM: distanceKm > 0 ? Math.round(distanceKm * 1000) : null,
        });
        break;
      case 'combate':
      case 'movilidad':
        onLog({ durationSec });
        break;
    }
  };

  if (keypadFor !== null) {
    // El teclado entra con el valor actual y devuelve el tecleado por el usuario.
    const cfg: Record<Exclude<KeypadFor, null>, { title: string; decimals: boolean; current: string; apply: (v: number) => void }> = {
      weight: {
        title: `PESO (${units.toUpperCase()})`,
        decimals: true,
        current: weightKg > 0 ? fmtNum(units === 'lb' ? weightKg * 2.20462 : weightKg, 1) : '',
        apply: (v) => setWeightKg(units === 'lb' ? v / 2.20462 : v),
      },
      reps: {
        title: 'REPETICIONES',
        decimals: false,
        current: reps > 0 ? String(reps) : '',
        apply: (v) => setReps(Math.max(1, Math.round(v))),
      },
      duration: {
        title: 'DURACIÓN (S)',
        decimals: false,
        current: durationSec > 0 ? String(durationSec) : '',
        apply: (v) => setDurationSec(Math.max(0, Math.round(v))),
      },
      distance: {
        title: 'DISTANCIA (KM)',
        decimals: true,
        current: distanceKm > 0 ? fmtNum(distanceKm, 2) : '',
        apply: (v) => setDistanceKm(v),
      },
      rpe: {
        title: 'RPE',
        decimals: true,
        current: rpe > 0 ? fmtNum(rpe, 1) : '',
        apply: (v) => setRpe(Math.min(10, Math.max(0, v))),
      },
    };
    const k = cfg[keypadFor];
    return (
      <View style={styles.root}>
        <NumericKeypad
          title={k.title}
          initial={k.current}
          allowDecimal={k.decimals}
          onConfirm={(v) => {
            k.apply(v);
            setKeypadFor(null);
          }}
          onCancel={() => setKeypadFor(null)}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {type === 'fuerza' || type === 'calistenia' ? (
        <>
          {(type === 'fuerza' || type === 'calistenia') && (
            <Stepper
              label={`Peso (${units})`}
              value={weightKg}
              min={0}
              max={600}
              step={step}
              onChange={setWeightKg}
              format={(v) =>
                v > 0 ? fmtNum(units === 'lb' ? v * 2.20462 : v, 1) : 'PESO CORPORAL'
              }
              onValuePress={() => setKeypadFor('weight')}
            />
          )}
          <Stepper
            label="Repeticiones"
            value={reps}
            min={1}
            max={50}
            step={1}
            onChange={setReps}
            onValuePress={() => setKeypadFor('reps')}
          />
          <Stepper
            label="RPE (opcional)"
            value={rpe}
            min={0}
            max={10}
            step={0.5}
            onChange={setRpe}
            format={(v) => (v > 0 ? fmtNum(v, 1) : '—')}
            onValuePress={() => setKeypadFor('rpe')}
          />
        </>
      ) : type === 'cardio' ? (
        <>
          <Stepper
            label="Duración"
            value={durationSec}
            min={60}
            max={18000}
            step={30}
            onChange={setDurationSec}
            format={fmtSec}
            onValuePress={() => setKeypadFor('duration')}
          />
          <Stepper
            label="Distancia (km)"
            value={distanceKm}
            min={0}
            max={100}
            step={0.5}
            onChange={setDistanceKm}
            format={(v) => (v > 0 ? fmtNum(v, 2) : '—')}
            onValuePress={() => setKeypadFor('distance')}
          />
          {pace ? (
            <View style={styles.paceRow}>
              <Label size={9} tracking={1.62}>
                RITMO
              </Label>
              <DataText size={13} weight="bold" color={colors.rest}>
                {pace}
              </DataText>
            </View>
          ) : null}
        </>
      ) : (
        <Stepper
          label={type === 'combate' ? 'Duración de ronda' : 'Duración'}
          value={durationSec}
          min={15}
          max={1800}
          step={15}
          onChange={setDurationSec}
          format={fmtSec}
          onValuePress={() => setKeypadFor('duration')}
        />
      )}
      <PrimaryAction label={markLabel} onPress={log} style={styles.markBtn} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
  },
  paceRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  markBtn: {
    marginTop: 8,
  },
});
