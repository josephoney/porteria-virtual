import { Redirect } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { modeForRole } from '@/auth/roles';
import { GuardShiftScreen } from '@/screens/guard-shift';

/** Turno es solo del guardia: el residente no abre turnos. */
export default function TurnoTab() {
  const { session } = useAuth();

  if (!session) return null;
  if (modeForRole(session.activeMembership.role) !== 'guard') {
    return <Redirect href="/inicio" />;
  }
  return <GuardShiftScreen />;
}
