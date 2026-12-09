import { Redirect } from 'expo-router';

/**
 * Ruta antigua del residente.
 *
 * La portada vive ahora en la pestaña `/inicio`, compartida con el guardia. Se
 * conserva la redirección para no romper enlaces guardados ni el historial de
 * navegación de una instalación previa.
 */
export default function LegacyHomeRoute() {
  return <Redirect href="/inicio" />;
}
