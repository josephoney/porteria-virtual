/**
 * Plural en español para los nombres de nivel que define el usuario.
 *
 * No es un pluralizador completo: cubre las terminaciones que aparecen en
 * nombres de estructuras (Torre, Casa, Unidad, Salón, Jardín, Luz, Ley).
 */
export function pluralizeEs(word: string): string {
  const lower = word.trim().toLocaleLowerCase('es');
  if (!lower) return lower;

  const last = lower.at(-1) ?? '';

  // Invariables terminadas en s o x (Lunes, Crisis, Sintaxis).
  if (last === 's' || last === 'x') return lower;

  if ('aeiouáéíóú'.includes(last)) return `${lower}s`;

  if (last === 'z') return `${lower.slice(0, -1)}ces`;

  // Ley → Leyes, Rey → Reyes.
  if (last === 'y') return `${lower.slice(0, -1)}yes`;

  // Consonante: las agudas terminadas en n o s pierden la tilde
  // (Salón → Salones, Jardín → Jardines) y luego reciben "es".
  const plain: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' };
  const withoutAccent = lower.replace(
    /([áéíóú])([ns])$/,
    (_match, vowel: string, consonant: string) => `${plain[vowel]}${consonant}`,
  );

  return `${withoutAccent}es`;
}

/** "1 unidad", "2 unidades". */
export function pluralizeCount(word: string, count: number): string {
  const label = count === 1 ? word.trim().toLocaleLowerCase('es') : pluralizeEs(word);
  return `${count} ${label}`;
}
