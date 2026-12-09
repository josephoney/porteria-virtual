import { Redirect } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { modeForRole } from '@/auth/roles';
import { ResidentUnitScreen } from '@/screens/resident-unit';

/** Mi unidad es solo del residente; el guardia no tiene unidad propia. */
export default function UnidadTab() {
  const { session } = useAuth();

  if (!session) return null;
  if (modeForRole(session.activeMembership.role) !== 'resident') {
    return <Redirect href="/inicio" />;
  }
  return <ResidentUnitScreen />;
}
