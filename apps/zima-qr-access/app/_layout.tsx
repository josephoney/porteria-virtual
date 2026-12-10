import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/auth/AuthContext';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: '700' },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen
            name="context"
            options={{ title: 'Elige un contexto', headerBackVisible: false }}
          />
          <Stack.Screen name="no-mode" options={{ title: 'Zima QR Access' }} />
          {/* Las pestañas traen su propio encabezado dentro de la pantalla. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* El modo guardia no existe en la PWA: esta ruta lo explica. */}
          <Stack.Screen name="app-movil" options={{ title: 'App móvil' }} />
          {/* Estas pantallas se abren encima de la barra: conservan el gesto de
              volver y no pierden la pestaña desde la que se abrieron. */}
          <Stack.Screen name="create" options={{ title: 'Nuevo pase' }} />
          <Stack.Screen name="pass/[id]" options={{ title: 'Pase' }} />
          {/* Primer ingreso del guardia: el título lo pone la pantalla dentro y
              el gesto de volver se desactiva cuando el nombre falta. */}
          <Stack.Screen name="guard-profile" options={{ title: 'Mis datos', headerShown: false }} />
          {/* Rutas antiguas: siguen existiendo como redirección a /inicio. */}
          <Stack.Screen name="home" options={{ headerShown: false }} />
          <Stack.Screen name="scan" options={{ headerShown: false }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
