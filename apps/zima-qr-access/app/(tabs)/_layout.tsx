import { Redirect, Tabs } from 'expo-router';
import type { ComponentType } from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { modeForRole } from '@/auth/roles';
import { LoadingView } from '@/components/ui';
import {
  ChatIcon,
  HomeIcon,
  ScanIcon,
  ShiftIcon,
  UnitIcon,
  type TabIconProps,
} from '@/components/tab-icons';
import { colors, layout, typography } from '@/theme';

interface TabDefinition {
  name: string;
  title: string;
  Icon: ComponentType<TabIconProps>;
}

/**
 * Orden de las pestañas por rol. El guardia necesita Turno antes que Accesos:
 * sin turno no se puede escanear, y esa es la regla que la app hace cumplir.
 */
const RESIDENT_TABS: TabDefinition[] = [
  { name: 'inicio', title: 'Inicio', Icon: HomeIcon },
  { name: 'unidad', title: 'Mi unidad', Icon: UnitIcon },
  { name: 'accesos', title: 'Accesos', Icon: ScanIcon },
];

const GUARD_TABS: TabDefinition[] = [
  { name: 'inicio', title: 'Inicio', Icon: HomeIcon },
  { name: 'turno', title: 'Turno', Icon: ShiftIcon },
  { name: 'accesos', title: 'Accesos', Icon: ScanIcon },
  { name: 'comunicacion', title: 'Comunicación', Icon: ChatIcon },
];

/** Rutas que existen para el otro rol y no deben aparecer en la barra. */
const HIDDEN_TABS = {
  resident: ['turno', 'comunicacion'],
  guard: ['unidad'],
} as const;

/**
 * Barra inferior. Las cinco pantallas se implementan una vez y cada rol ve solo
 * las suyas: las demás se registran con `href: null`, así la ruta sigue
 * existiendo pero no se muestra.
 */
export default function TabsLayout() {
  const { session, loading } = useAuth();
  const insets = useSafeAreaInsets();

  if (loading) return <LoadingView message="Restaurando sesión…" />;
  if (!session) return <Redirect href="/" />;

  const mode = modeForRole(session.activeMembership.role);
  if (mode === 'none') return <Redirect href="/no-mode" />;
  // El guardia sin nombre ni apellido no opera: el registro de turnos y la
  // bitácora lo necesitan, y no hay a quién avisar en una emergencia.
  // En el navegador solo vive el residente: el escáner del guardia necesita cámara
  // nativa y, en iOS, `BarcodeDetector`, que Safari no implementa.
  if (mode === 'guard' && Platform.OS === 'web') return <Redirect href="/app-movil" />;
  if (mode === 'guard' && session.user.nameMissing) return <Redirect href="/guard-profile" />;

  const tabs = mode === 'guard' ? GUARD_TABS : RESIDENT_TABS;
  const hidden = mode === 'guard' ? HIDDEN_TABS.guard : HIDDEN_TABS.resident;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: layout.tabBar + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: {
          fontSize: typography.tiny,
          fontWeight: '700',
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      {tabs.map(({ name, title, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarAccessibilityLabel: title,
            // El color lo decide la barra según el foco en vez de heredar el
            // `ColorValue` de expo-router: los íconos son SVG y necesitan una
            // cadena, y así el contraste es el mismo que el de la etiqueta.
            tabBarIcon: ({ focused }) => (
              <Icon color={focused ? colors.primary : colors.textMuted} size={26} />
            ),
          }}
        />
      ))}
      {hidden.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ href: null }} />
      ))}
    </Tabs>
  );
}
