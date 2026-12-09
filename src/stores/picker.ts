import { create } from 'zustand';

import type { ExerciseRow } from '@/types';

interface PickerState {
  /** Ejercicio elegido en el selector, a la espera de que el editor lo consuma. */
  picked: ExerciseRow | null;
  pick: (exercise: ExerciseRow) => void;
  consume: () => void;
}

/** Canal de vuelta del selector de ejercicios al editor de rutina:
 *  el selector hace pick() y back(); el editor lo añade y consume(). */
export const usePickerStore = create<PickerState>((set) => ({
  picked: null,
  pick: (exercise) => set({ picked: exercise }),
  consume: () => set({ picked: null }),
}));
