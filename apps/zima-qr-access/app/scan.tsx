import { Redirect } from 'expo-router';

/**
 * Ruta antigua del guardia.
 *
 * El flujo del guardia se reparte ahora en tres pestañas (Inicio, Turno y
 * Accesos). Se conserva la redirección para no romper enlaces guardados ni el
 * historial de navegación de una instalación previa.
 */
export default function LegacyScanRoute() {
  return <Redirect href="/inicio" />;
}
