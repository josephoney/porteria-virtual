import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Text } from 'react-native';

import { getGuardDetail, updateGuardProfile } from '@/api/guards';
import { useAuth } from '@/auth/AuthContext';
import { homeForRole, modeForRole } from '@/auth/roles';
import { Button, Card, Field, LoadingView, Screen, ui } from '@/components/ui';
import { HelpTitle } from '@/components/help-hint';
import { confirmDestructive } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';

interface FormState {
  firstName: string;
  lastName: string;
  phone: string;
  bloodType: string;
  supervisorName: string;
  supervisorPhone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

const EMPTY_FORM: FormState = {
  firstName: '',
  lastName: '',
  phone: '',
  bloodType: '',
  supervisorName: '',
  supervisorPhone: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
};

/**
 * Datos del guardia: primer ingreso y edición posterior.
 *
 * La administración crea la cuenta con correo y contraseña, así que `people`
 * puede quedar sin nombre. Sin nombre, el registro de turnos y la bitácora
 * muestran el correo, y una emergencia no tiene a quién avisar: por eso el
 * nombre y el apellido son obligatorios y el resto se puede posponer.
 */
export default function GuardProfileScreen() {
  const { session, request, refreshSession, signOut } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const communityId = session?.activeMembership.communityId ?? null;
  const personId = session?.user.personId ?? null;
  // Sin nombre o apellido el paso no se puede saltar: la app no deja operar.
  const mandatory = Boolean(session?.user.nameMissing);

  useEffect(() => {
    if (!communityId || !personId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const detail = await getGuardDetail(request, communityId, personId);
        if (cancelled) return;
        setForm({
          firstName: detail.profile.firstName ?? '',
          lastName: detail.profile.lastName ?? '',
          phone: detail.profile.phone ?? '',
          bloodType: detail.profile.bloodType ?? '',
          supervisorName: detail.profile.supervisorName ?? '',
          supervisorPhone: detail.profile.supervisorPhone ?? '',
          emergencyContactName: detail.profile.emergencyContactName ?? '',
          emergencyContactPhone: detail.profile.emergencyContactPhone ?? '',
        });
      } catch (loadError) {
        if (!cancelled) setError(errorMessage(loadError));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [communityId, personId, request]);

  if (!session) return <Redirect href="/" />;
  if (modeForRole(session.activeMembership.role) !== 'guard') {
    return <Redirect href={homeForRole(session.activeMembership.role)} />;
  }
  // El perfil del guardia no aplica en la PWA.
  if (Platform.OS === 'web') return <Redirect href="/app-movil" />;

  function setField(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  }

  async function onSave() {
    if (!communityId || !personId) {
      setError('Tu usuario no tiene una comunidad asignada. Pide ayuda al administrador.');
      return;
    }

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('Escribe tu nombre y tu apellido para continuar.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await updateGuardProfile(request, communityId, personId, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim() || null,
        bloodType: form.bloodType.trim().toUpperCase() || null,
        supervisorName: form.supervisorName.trim() || null,
        supervisorPhone: form.supervisorPhone.trim() || null,
        emergencyContactName: form.emergencyContactName.trim() || null,
        emergencyContactPhone: form.emergencyContactPhone.trim() || null,
      });
      // El nombre viaja dentro de la sesión: sin refrescarla, el encabezado
      // seguiría mostrando el correo hasta cerrar y volver a entrar.
      await refreshSession();
      if (mandatory) {
        router.replace('/inicio');
      } else if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/inicio');
      }
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  function onExit() {
    confirmDestructive({
      title: 'Cerrar sesión',
      message:
        'Sin tu nombre no puedes registrar turnos ni escanear accesos. Puedes volver a entrar cuando lo tengas a mano.',
      confirmLabel: 'Cerrar sesión',
      onConfirm: () => {
        void (async () => {
          await signOut();
          router.replace('/');
        })();
      },
    });
  }

  return (
    <Screen>
      {/* El encabezado de esta pantalla está apagado y el título cambia cuando
          faltan el nombre y el apellido: por eso el título lo pone la pantalla. */}
      <HelpTitle
        title={mandatory ? 'Completa tus datos' : 'Mis datos'}
        style={ui.title}
        help={
          mandatory
            ? 'Tu cuenta todavía no tiene nombre y apellido. Los usamos en el registro de turnos y para avisarle a alguien si te pasa algo durante el turno.'
            : 'Estos datos los usa la administración para saber a quién llamar en una emergencia. Puedes corregirlos cuando quieras.'
        }
      />

      {loading ? (
        <LoadingView message="Cargando tus datos…" />
      ) : (
        <>
          <Card>
            <Text style={ui.sectionTitle}>Identificación</Text>
            <Field
              label="Nombre"
              value={form.firstName}
              onChangeText={(value) => setField('firstName', value)}
              autoCapitalize="words"
            />
            <Field
              label="Apellido"
              value={form.lastName}
              onChangeText={(value) => setField('lastName', value)}
              autoCapitalize="words"
            />
            <Field
              label="Teléfono (opcional)"
              value={form.phone}
              onChangeText={(value) => setField('phone', value)}
              placeholder="Número al que te puedan llamar"
              keyboardType="phone-pad"
            />
          </Card>

          <Card>
            {/* "Opcional" se ve sin abrir la ayuda: es lo que decide si el guardia
                llena la tarjeta o la salta. */}
            <HelpTitle
              title="Emergencias (opcional)"
              help="Si lo dejas vacío, puedes completarlo después."
            />
            <Field
              label="RH"
              value={form.bloodType}
              onChangeText={(value) => setField('bloodType', value)}
              placeholder="O+"
              autoCapitalize="characters"
              maxLength={8}
            />
            <Field
              label="Jefe inmediato"
              value={form.supervisorName}
              onChangeText={(value) => setField('supervisorName', value)}
              placeholder="Nombre del jefe o supervisor"
              autoCapitalize="words"
            />
            <Field
              label="Teléfono del jefe"
              value={form.supervisorPhone}
              onChangeText={(value) => setField('supervisorPhone', value)}
              placeholder="Número del jefe o supervisor"
              keyboardType="phone-pad"
            />
            <Field
              label="Contacto de emergencia"
              value={form.emergencyContactName}
              onChangeText={(value) => setField('emergencyContactName', value)}
              placeholder="Nombre del contacto"
              autoCapitalize="words"
            />
            <Field
              label="Teléfono de emergencia"
              value={form.emergencyContactPhone}
              onChangeText={(value) => setField('emergencyContactPhone', value)}
              placeholder="Número del contacto"
              keyboardType="phone-pad"
            />
          </Card>

          {error ? <Text style={ui.error}>{error}</Text> : null}

          <Button
            label={mandatory ? 'Guardar y continuar' : 'Guardar cambios'}
            onPress={onSave}
            loading={saving}
          />
          {mandatory ? (
            <Button label="Cerrar sesión" variant="ghost" onPress={onExit} />
          ) : (
            <Button
              label="Cancelar"
              variant="ghost"
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/inicio'))}
            />
          )}
        </>
      )}
    </Screen>
  );
}
