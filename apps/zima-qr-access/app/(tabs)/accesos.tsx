import { useAuth } from '@/auth/AuthContext';
import { modeForRole } from '@/auth/roles';
import { GuardScanScreen } from '@/screens/guard-scan';
import { ResidentPassesScreen } from '@/screens/resident-passes';

/**
 * Accesos de los dos roles: el residente administra sus pases y el guardia
 * escanea y registra dentro de su turno.
 */
export default function AccesosTab() {
  const { session } = useAuth();

  if (!session) return null;
  return modeForRole(session.activeMembership.role) === 'guard' ? (
    <GuardScanScreen />
  ) : (
    <ResidentPassesScreen />
  );
}
