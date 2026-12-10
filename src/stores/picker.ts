import { create } from 'zustand';

import type { ExerciseRow } from '@/types';

export type PickerDest = 'editor' | 'session';

interface PickerState {
  /** Ejercicio elegido en el selector, a la espera de que su destinatario lo consuma. */
  picked: ExerciseRow | null;
  /** Quién pidió el ejercicio: el editor y la sesión activa pueden coexistir montados. */
  dest: PickerDest;
  pick: (exercise: ExerciseRow, dest: PickerDest) => void;
  consume: () => void;
}

/** Canal de vuelta del /selector a quien lo abrió:
 *  el selector hace pick() y back(); su destinatario lo añade y consume(). */
export const usePickerStore = create<PickerState>((set) => ({
  picked: null,
  dest: 'editor',
  pick: (exercise, dest) => set({ picked: exercise, dest }),
  consume: () => set({ picked: null }),
}));
