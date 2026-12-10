import { Redirect, useRouter } from 'expo-router';
import { Platform, Text } from 'react-native';

import { useAuth } from '@/auth/AuthContext';
import { modeForRole } from '@/auth/roles';
import { Button, Card, LoadingView, Screen, ui } from '@/components/ui';

/**
 * El modo guardia no vive en el navegador.
 *
 * `expo-camera` en web depende de `BarcodeDetector`, que Safari no implementa, y el
 * escaneo es la razón de ser del guardia: por eso la PWA solo sirve al residente y
 * esta pantalla remite a la app instalada. En la app nativa la ruta no aplica y
 * devuelve a cada rol a su inicio.
 */
export default function MobileOnlyScreen() {
  const { session, loading, signOut } = useAuth();
  const router = useRouter();

  if (loading) {
    return <LoadingView message="Restaurando sesión…" />;
  }
  if (!session) {
    return <Redirect href="/" />;
  }
  if (Platform.OS !== 'web' || modeForRole(session.activeMembership.role) !== 'guard') {
    return <Redirect href="/inicio" />;
  }

  const onSignOut = async () => {
    await signOut();
    router.replace('/');
  };

  return (
    <Screen>
      <Card>
        <Text style={ui.heading}>Usa la app móvil</Text>
        <Text style={ui.body}>
          El escaneo de pases y el turno del guardia funcionan en la app instalada. En el navegador
          solo está disponible el modo residente.
        </Text>
      </Card>
      <Button label="Cerrar sesión" variant="secondary" onPress={onSignOut} />
    </Screen>
  );
}
