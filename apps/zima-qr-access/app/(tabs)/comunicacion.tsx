import { Redirect } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { modeForRole } from '@/auth/roles';
import { GuardCommunicationScreen } from '@/screens/guard-communication';

/** Comunicación es del guardia: el residente habla con la administración. */
export default function ComunicacionTab() {
  const { session } = useAuth();

  if (!session) return null;
  if (modeForRole(session.activeMembership.role) !== 'guard') {
    return <Redirect href="/inicio" />;
  }
  return <GuardCommunicationScreen />;
}
