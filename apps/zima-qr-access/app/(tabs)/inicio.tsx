import { useAuth } from '@/auth/AuthContext';
import { modeForRole } from '@/auth/roles';
import { GuardHomeScreen } from '@/screens/guard-home';
import { ResidentHomeScreen } from '@/screens/resident-home';

/**
 * Inicio de los dos roles. La pestaña es la misma ruta; lo que cambia es qué
 * resumen se muestra: el residente ve sus pases y el guardia el estado de su
 * turno.
 */
export default function InicioTab() {
  const { session } = useAuth();

  if (!session) return null;
  return modeForRole(session.activeMembership.role) === 'guard' ? (
    <GuardHomeScreen />
  ) : (
    <ResidentHomeScreen />
  );
}
