import { Image, StyleSheet, View } from 'react-native';

import { DataText } from '@/components/data-text';
import { EXERCISE_PHOTOS } from '@/data/photos';
import { colors } from '@/theme';

interface ExercisePhotoProps {
  /** Id del ejercicio (UUID de la biblioteca). */
  id: string;
  /** Nombre: alimenta el lector de pantallas y la inicial del marco vacío. */
  name: string;
  /** Lado del cuadrado en las filas de listas (Biblioteca, selector). */
  size?: number;
  /** Variante del detalle: ancho completo a 3:2, la proporción de la fuente. */
  hero?: boolean;
}

/**
 * Foto de ejercicio del mundo: blanco y negro, marco hairline, cero adorno.
 * Los ejercicios sin foto (propios, listas de combate y cardio, y 3 kettlebell
 * que la fuente no trae) enseñan un marco vacío honesto con su inicial —
 * nunca una foto que no sea la del ejercicio.
 */
export function ExercisePhoto({ id, name, size = 56, hero = false }: ExercisePhotoProps) {
  const photo = EXERCISE_PHOTOS[id];
  const frameStyle = hero ? styles.hero : { width: size, height: size };

  if (photo === undefined) {
    // Array.from: un emoji es un par surrogate y charAt(0) devolvería media
    // secuencia — el tofu que justo acabamos de enterrar en el teclado.
    const initial = (Array.from(name.trim())[0] ?? '·').toUpperCase();
    return (
      <View
        style={[styles.frame, frameStyle, styles.empty]}
        accessible={hero}
        accessibilityLabel={hero ? 'Sin foto de este ejercicio' : undefined}
      >
        <DataText size={hero ? 28 : 16} weight="semibold" dim>
          {initial}
        </DataText>
      </View>
    );
  }

  return (
    <View style={[styles.frame, frameStyle]}>
      <Image
        source={photo}
        style={styles.image}
        resizeMode="cover"
        // El héroe es una imagen con su etiqueta; en las filas la miniatura es
        // decorativa — la fila ya se anuncia como «Abrir X» y TalkBack no debe
        // detenerse dos veces por la misma acción.
        accessible={hero}
        accessibilityRole={hero ? 'image' : undefined}
        accessibilityLabel={`Foto de ${name}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1,
    borderColor: colors.hairline,
    overflow: 'hidden',
  },
  image: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    width: '100%',
    aspectRatio: 3 / 2,
  },
});
