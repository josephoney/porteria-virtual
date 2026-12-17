import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import {
  PERMANENT_PASS_UNTIL,
  isPermanentPass,
  type PassCompanion,
  type PassLinkResponse,
} from '@porteria/shared';
import { useAuth } from '@/auth/AuthContext';
import { homeForRole, modeForRole } from '@/auth/roles';
import { DateTimeField } from '@/components/date-time-field';
import { HelpHint, HelpTitle } from '@/components/help-hint';
import { Button, Card, CollapsibleSection, Divider, Field, Screen, ui } from '@/components/ui';
import { errorMessage } from '@/lib/errors';
import { colors, layout, radius, spacing, typography } from '@/theme';

type ValidityMode = 'today' | 'tomorrow' | 'range' | 'recurrent';
type Recurrence = 'once' | 'range' | 'weekly';

/**
 * Un error de validación dice si el campo vive en Opciones avanzadas, para
 * abrir ese bloque cuando el mensaje apunta a algo que está cerrado.
 */
interface ValidationIssue {
  message: string;
  advanced: boolean;
}

const MAX_COMPANIONS = 10;

interface UnitDestination {
  id: string;
  name: string;
  path?: string;
}

const VALIDITY_OPTIONS: Array<{ value: ValidityMode; label: string }> = [
  { value: 'today', label: 'Hoy' },
  { value: 'tomorrow', label: 'Mañana' },
  { value: 'range', label: 'Varios días' },
  { value: 'recurrent', label: 'Recurrente' },
];

/** Monday first, as the resident reads a calendar. 0 is Sunday in the API. */
const WEEKDAYS: Array<{ value: number; short: string; name: string }> = [
  { value: 1, short: 'L', name: 'lunes' },
  { value: 2, short: 'M', name: 'martes' },
  { value: 3, short: 'X', name: 'miércoles' },
  { value: 4, short: 'J', name: 'jueves' },
  { value: 5, short: 'V', name: 'viernes' },
  { value: 6, short: 'S', name: 'sábado' },
  { value: 0, short: 'D', name: 'domingo' },
];

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function endOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function atTime(day: Date, time: Date) {
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    time.getHours(),
    time.getMinutes(),
    0,
    0,
  );
}

function atClock(day: Date, hours: number, minutes: number) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes, 0, 0);
}

function formatDate(date: Date) {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function formatTime(date: Date) {
  const hours = date.getHours();
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${pad(date.getMinutes())} ${suffix}`;
}

function time24(date: Date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function minutesOfDay(date: Date) {
  return date.getHours() * 60 + date.getMinutes();
}

function daysLabel(days: number[]) {
  const names = WEEKDAYS.filter((day) => days.includes(day.value)).map((day) => day.name);
  if (names.length === 0) return 'Ningún día';
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

function ToggleRow({
  label,
  hint,
  help,
  value,
  onValueChange,
  disabled,
}: {
  label: string;
  /** Aviso que depende del estado del formulario: se ve sin tocar nada. */
  hint?: string;
  /** Explicación permanente: va detrás del "?" para no competir con los campos. */
  help?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchBody}>
        <View style={styles.switchLabelRow}>
          <Text style={styles.switchText}>{label}</Text>
          {help ? <HelpHint text={help} label={label} /> : null}
        </View>
        {hint ? <Text style={ui.muted}>{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor={colors.white}
      />
    </View>
  );
}

export default function CreatePassScreen() {
  const router = useRouter();
  const { session, request } = useAuth();

  // The session only carries the unit id. The readable path is fetched once so
  // the resident sees the actual unit instead of a UUID.
  const unitId = session?.activeMembership?.locationUnitId ?? null;

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [document, setDocument] = useState('');
  const [companions, setCompanions] = useState<PassCompanion[]>([]);
  const [hasVehicle, setHasVehicle] = useState(false);
  const [plate, setPlate] = useState('');
  const [pin, setPin] = useState('');

  const [mode, setMode] = useState<ValidityMode>('today');
  const [immediate, setImmediate] = useState(true);
  const [hasSchedule, setHasSchedule] = useState(false);
  const [startTime, setStartTime] = useState<Date>(() => atClock(new Date(), 8, 0));
  const [endTime, setEndTime] = useState<Date>(() => atClock(new Date(), 18, 0));
  const [rangeFrom, setRangeFrom] = useState<Date>(() => startOfDay(new Date()));
  const [rangeUntil, setRangeUntil] = useState<Date>(() => startOfDay(addDays(new Date(), 1)));
  const [recurrenceFrom, setRecurrenceFrom] = useState<Date>(() => startOfDay(new Date()));
  const [recurrenceUntil, setRecurrenceUntil] = useState<Date | null>(null);
  const [allowedDays, setAllowedDays] = useState<number[]>([]);
  const [entryOnly, setEntryOnly] = useState(false);
  const [maxUses, setMaxUses] = useState('1');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // El bloque de opciones avanzadas se abre solo si la validación falla en un
  // campo que está adentro.
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [unitLabel, setUnitLabel] = useState<string | null>(null);
  const [unitLoading, setUnitLoading] = useState(() => Boolean(unitId));

  useEffect(() => {
    if (!unitId) {
      setUnitLabel(null);
      setUnitLoading(false);
      return;
    }

    let cancelled = false;
    setUnitLoading(true);

    void (async () => {
      try {
        const destinations = await request<UnitDestination[]>('/api/passes/destinations');
        if (cancelled) return;
        const unit = destinations.find((destination) => destination.id === unitId);
        setUnitLabel(unit?.path || unit?.name || null);
      } catch {
        if (!cancelled) setUnitLabel(null);
      } finally {
        if (!cancelled) setUnitLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [request, unitId]);

  if (!session) return <Redirect href="/" />;
  if (modeForRole(session.activeMembership.role) !== 'resident') {
    return <Redirect href={homeForRole(session.activeMembership.role)} />;
  }

  const recurrence: Recurrence =
    mode === 'recurrent' ? 'weekly' : mode === 'range' ? 'range' : 'once';
  const isRecurrent = mode === 'recurrent';
  const effectiveImmediate = mode === 'today' && immediate;
  const usesValue = Number(maxUses);

  /**
   * Una línea que dice qué quedó configurado dentro del bloque cerrado. Sin
   * esto, el residente tendría que abrirlo para recordar si puso vehículo.
   */
  const advancedSummary = (() => {
    const parts: string[] = [];
    if (companions.length > 0) {
      parts.push(
        `${companions.length} ${companions.length === 1 ? 'acompañante' : 'acompañantes'}`,
      );
    }
    if (hasVehicle) {
      parts.push(plate.trim() ? `Vehículo ${plate.trim().toUpperCase()}` : 'Vehículo');
    }
    if (hasSchedule) parts.push('Horario');
    if (!entryOnly) parts.push(`${usesValue || 1} ${usesValue === 1 ? 'uso' : 'usos'}`);
    if (pin) parts.push('PIN activo');
    return parts.join(' · ');
  })();

  function selectMode(next: ValidityMode) {
    setMode(next);
    setImmediate(next === 'today');
    setError('');
  }

  function toggleDay(day: number) {
    setAllowedDays((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day],
    );
    setError('');
  }

  function addCompanion() {
    setCompanions((current) =>
      current.length >= MAX_COMPANIONS
        ? current
        : [...current, { firstName: '', lastName: '', document: '' }],
    );
    setError('');
  }

  function updateCompanion(index: number, field: keyof PassCompanion, value: string) {
    setCompanions((current) =>
      current.map((companion, position) =>
        position === index ? { ...companion, [field]: value } : companion,
      ),
    );
    setError('');
  }

  function removeCompanion(index: number) {
    setCompanions((current) => current.filter((_, position) => position !== index));
    setError('');
  }

  function trimmedCompanions(): PassCompanion[] {
    return companions.map((companion) => ({
      firstName: companion.firstName.trim(),
      lastName: companion.lastName.trim(),
      document: companion.document.trim(),
    }));
  }

  function validityStart(day: Date) {
    return hasSchedule ? atTime(day, startTime) : startOfDay(day);
  }

  function buildWindow(now: Date): { start: Date; end: Date } {
    if (mode === 'today') {
      return {
        start: effectiveImmediate ? now : validityStart(now),
        end: endOfDay(now),
      };
    }

    if (mode === 'tomorrow') {
      const tomorrow = addDays(now, 1);
      return { start: validityStart(tomorrow), end: endOfDay(tomorrow) };
    }

    if (mode === 'range') {
      return { start: validityStart(rangeFrom), end: endOfDay(rangeUntil) };
    }

    return {
      start: validityStart(recurrenceFrom),
      end: recurrenceUntil ? endOfDay(recurrenceUntil) : new Date(PERMANENT_PASS_UNTIL),
    };
  }

  function describeRule(now: Date) {
    const window = buildWindow(now);
    const range = `del ${formatDate(window.start)} al ${formatDate(window.end)}`;
    let when: string;

    if (recurrence === 'weekly') {
      when = isPermanentPass(window.end)
        ? `${daysLabel(allowedDays)} desde el ${formatDate(window.start)}`
        : `${daysLabel(allowedDays)} ${range}`;
    } else if (recurrence === 'range') {
      when = `Todos los días ${range}`;
    } else if (effectiveImmediate) {
      when = `Desde ahora hasta el ${formatDate(window.end)}`;
    } else {
      when = `Vigencia única ${range}`;
    }

    const hours = hasSchedule
      ? effectiveImmediate
        ? `desde la confirmación hasta ${formatTime(endTime)}`
        : `de ${formatTime(startTime)} a ${formatTime(endTime)}`
      : 'en cualquier horario';
    const uses = entryOnly
      ? 'sólo entrada'
      : recurrence === 'once'
        ? `${usesValue} ${usesValue === 1 ? 'uso' : 'usos'} en total`
        : `hasta ${usesValue} ${usesValue === 1 ? 'uso' : 'usos'} por día`;

    return `${when.charAt(0).toUpperCase()}${when.slice(1)}, ${hours} · ${uses}.`;
  }

  function validate(now: Date): ValidationIssue | null {
    if (!unitId) {
      return { message: 'Tu usuario no tiene una unidad asignada.', advanced: false };
    }
    if (!firstName.trim() || !lastName.trim() || !document.trim()) {
      return { message: 'Completa nombre, apellido y documento.', advanced: false };
    }

    if (companions.length > MAX_COMPANIONS) {
      return { message: `Puedes agregar hasta ${MAX_COMPANIONS} acompañantes.`, advanced: true };
    }
    const companionValues = trimmedCompanions();
    if (
      companionValues.some(
        (companion) => !companion.firstName || !companion.lastName || !companion.document,
      )
    ) {
      return {
        message: 'Completa nombre, apellido y documento de cada acompañante.',
        advanced: true,
      };
    }
    const companionDocuments = new Set(
      companionValues.map((companion) => companion.document.toLowerCase()),
    );
    if (companionDocuments.size !== companionValues.length) {
      return { message: 'Hay acompañantes con el mismo documento.', advanced: true };
    }

    if (mode === 'range' && startOfDay(rangeUntil).getTime() < startOfDay(rangeFrom).getTime()) {
      return {
        message: 'La fecha de fin debe ser igual o posterior a la de inicio.',
        advanced: false,
      };
    }

    if (isRecurrent) {
      if (allowedDays.length === 0) {
        return { message: 'Marca al menos un día de la semana.', advanced: false };
      }
      if (
        recurrenceUntil &&
        startOfDay(recurrenceUntil).getTime() < startOfDay(recurrenceFrom).getTime()
      ) {
        return {
          message: 'La fecha de fin de la recurrencia no puede ser anterior al inicio.',
          advanced: false,
        };
      }
    }

    const window = buildWindow(now);
    if (window.end.getTime() <= window.start.getTime()) {
      return { message: 'La vigencia debe terminar después de empezar.', advanced: false };
    }

    if (hasSchedule) {
      if (effectiveImmediate) {
        if (minutesOfDay(endTime) <= minutesOfDay(now)) {
          return { message: 'La hora final debe ser posterior a la hora actual.', advanced: true };
        }
      } else if (minutesOfDay(startTime) >= minutesOfDay(endTime)) {
        return { message: 'La hora de inicio debe ser anterior a la hora final.', advanced: true };
      }
    }

    if (hasVehicle && !plate.trim()) {
      return { message: 'Ingresa la placa del vehículo.', advanced: true };
    }
    if (!entryOnly && (!Number.isInteger(usesValue) || usesValue < 1 || usesValue > 20)) {
      return { message: 'Elige entre 1 y 20 usos.', advanced: true };
    }
    if (pin && !/^\d{4}$/.test(pin)) {
      return { message: 'El PIN tiene que tener 4 dígitos.', advanced: true };
    }

    return null;
  }

  async function onSubmit() {
    const now = new Date();
    const issue = validate(now);
    if (issue) {
      // Si el campo vive en Opciones avanzadas, el bloque se abre solo: el
      // mensaje no puede apuntar a algo que está escondido.
      if (issue.advanced) setAdvancedOpen(true);
      setError(issue.message);
      return;
    }

    if (!unitId) {
      setError('Tu usuario no tiene una unidad asignada.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const window = buildWindow(now);
      const timeFrom = hasSchedule ? (effectiveImmediate ? time24(now) : time24(startTime)) : null;
      const timeTo = hasSchedule ? time24(endTime) : null;

      const result = await request<PassLinkResponse>('/api/passes', {
        method: 'POST',
        body: {
          locationUnitId: unitId,
          visitorFirstName: firstName.trim(),
          visitorLastName: lastName.trim(),
          visitorDocument: document.trim(),
          ...(companions.length > 0 ? { companions: trimmedCompanions() } : {}),
          hasVehicle,
          vehiclePlate: hasVehicle ? plate.trim().toUpperCase() : null,
          type: entryOnly ? 'entry_only' : 'entry_exit',
          recurrence,
          ...(recurrence === 'weekly' ? { allowedDays } : {}),
          ...(timeFrom && timeTo ? { timeFrom, timeTo } : {}),
          ...(entryOnly ? {} : { maxUses: usesValue }),
          validFrom: window.start.toISOString(),
          validUntil: window.end.toISOString(),
          pin: pin || null,
        },
      });

      router.replace({
        pathname: '/pass/[id]',
        params: { id: result.pass.id, shareUrl: result.shareUrl },
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Card>
        {/* El título de la pantalla lo pone el encabezado de navegación: repetirlo
            acá solo empujaba el primer campo fuera de vista. */}
        <HelpTitle
          title="Visitante"
          help='Con el nombre del visitante y la vigencia alcanza. Lo demás es opcional y está en "Opciones avanzadas".'
        />
        {/* Sin placeholder: repetía la etiqueta palabra por palabra. */}
        <Field label="Nombre" value={firstName} onChangeText={setFirstName} />
        <Field label="Apellido" value={lastName} onChangeText={setLastName} />
        <Field
          label="Documento"
          value={document}
          onChangeText={setDocument}
          autoCapitalize="none"
        />
      </Card>

      <Card>
        <Text style={ui.sectionTitle}>Vigencia</Text>
        <View style={styles.segmentRow}>
          {VALIDITY_OPTIONS.map((option) => {
            const active = mode === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => selectMode(option.value)}
                style={[styles.segment, active && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {mode === 'range' ? (
          <>
            <DateTimeField
              label="Desde"
              value={rangeFrom}
              mode="date"
              minimumDate={startOfDay(new Date())}
              onChange={(date) => {
                const next = startOfDay(date);
                setRangeFrom(next);
                if (rangeUntil.getTime() < next.getTime()) setRangeUntil(next);
              }}
            />
            <DateTimeField
              label="Hasta"
              value={rangeUntil}
              mode="date"
              minimumDate={rangeFrom}
              onChange={(date) => setRangeUntil(startOfDay(date))}
            />
          </>
        ) : null}

        {isRecurrent ? (
          <View style={styles.recurrentBox}>
            <HelpTitle
              title="Días permitidos"
              style={styles.fieldLabel}
              help="El horario se elige en Opciones avanzadas, dentro de Horario. Sin fecha de fin, la recurrencia no vence."
            />
            <View style={styles.chipsRow}>
              {WEEKDAYS.map((day) => {
                const active = allowedDays.includes(day.value);
                return (
                  <Pressable
                    key={day.value}
                    accessibilityLabel={day.name}
                    accessibilityState={{ selected: active }}
                    onPress={() => toggleDay(day.value)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {day.short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <DateTimeField
              label="Desde (opcional)"
              value={recurrenceFrom}
              mode="date"
              minimumDate={startOfDay(new Date())}
              onChange={(date) => {
                const next = startOfDay(date);
                setRecurrenceFrom(next);
                if (recurrenceUntil && recurrenceUntil.getTime() < next.getTime()) {
                  setRecurrenceUntil(next);
                }
              }}
            />
            <DateTimeField
              label="Hasta (opcional)"
              value={recurrenceUntil}
              mode="date"
              minimumDate={recurrenceFrom}
              onChange={(date) => setRecurrenceUntil(startOfDay(date))}
              onClear={() => setRecurrenceUntil(null)}
              placeholder="Sin vencimiento"
            />
          </View>
        ) : null}
      </Card>

      <CollapsibleSection
        title="Opciones avanzadas"
        badge={advancedSummary || 'Opcional'}
        open={advancedOpen}
        onOpenChange={setAdvancedOpen}
      >
        <HelpTitle
          title="Acompañantes"
          style={styles.advancedTitle}
          help={`Llegan con el visitante principal y comparten el mismo QR. Máximo ${MAX_COMPANIONS}.`}
        />
        {companions.map((companion, index) => (
          <View key={`companion-${index}`} style={styles.companionRow}>
            <View style={styles.companionHeader}>
              <Text style={styles.fieldLabel}>Acompañante {index + 1}</Text>
              <Pressable onPress={() => removeCompanion(index)} hitSlop={8}>
                <Text style={ui.link}>Quitar</Text>
              </Pressable>
            </View>
            <Field
              label="Nombre"
              value={companion.firstName}
              onChangeText={(value) => updateCompanion(index, 'firstName', value)}
            />
            <Field
              label="Apellido"
              value={companion.lastName}
              onChangeText={(value) => updateCompanion(index, 'lastName', value)}
            />
            <Field
              label="Documento"
              value={companion.document}
              onChangeText={(value) => updateCompanion(index, 'document', value)}
              autoCapitalize="none"
            />
          </View>
        ))}
        <Button
          label="Agregar acompañante"
          variant="secondary"
          onPress={addCompanion}
          disabled={companions.length >= MAX_COMPANIONS}
        />

        <Divider />

        <HelpTitle
          title="Vehículo"
          style={styles.advancedTitle}
          help="La placa queda en el pase: el guardia la ve al escanearlo y en la actividad del turno."
        />
        <ToggleRow label="Ingresa en vehículo" value={hasVehicle} onValueChange={setHasVehicle} />
        {hasVehicle ? (
          <Field
            label="Placa"
            value={plate}
            onChangeText={setPlate}
            placeholder="ABC123"
            autoCapitalize="characters"
          />
        ) : null}

        <Divider />

        <Text style={styles.advancedTitle}>Horario</Text>
        {mode === 'today' ? (
          <ToggleRow
            label="Entrada inmediata"
            hint={
              immediate
                ? 'El pase empieza en el momento en que lo confirmas.'
                : 'Elige abajo la hora de inicio.'
            }
            value={immediate}
            onValueChange={(value) => {
              setImmediate(value);
              if (!value) setHasSchedule(true);
              setError('');
            }}
          />
        ) : null}
        <ToggleRow
          label="Restringir horario"
          help="Apagado, el pase sirve a cualquier hora. Con una hora de inicio elegida, el horario queda activo."
          value={hasSchedule}
          onValueChange={(value) => {
            setHasSchedule(value);
            setError('');
          }}
          disabled={mode === 'today' && !immediate}
        />
        {hasSchedule ? (
          <>
            <DateTimeField
              label="Hora inicio"
              value={effectiveImmediate ? new Date() : startTime}
              mode="time"
              onChange={setStartTime}
              disabled={effectiveImmediate}
            />
            {effectiveImmediate ? (
              <Text style={ui.muted}>Con entrada inmediata, el pase empieza ahora.</Text>
            ) : null}
            <DateTimeField label="Hora final" value={endTime} mode="time" onChange={setEndTime} />
          </>
        ) : null}

        <Divider />

        {/* 1 uso no es una ayuda: es lo que va a decir el pase, y se queda a la vista. */}
        <HelpTitle
          title="Usos"
          style={styles.advancedTitle}
          help={
            entryOnly
              ? 'El pase se consume al entrar y no hace falta registrar la salida.'
              : recurrence === 'once'
                ? 'Se cuentan en total, sin importar el día.'
                : 'Se reinician cada día. 1 uso = entrada y salida.'
          }
        />
        {entryOnly ? (
          <Text style={ui.body}>1 uso. El pase se consume al entrar.</Text>
        ) : (
          <Field
            label={recurrence === 'once' ? 'Usos permitidos' : 'Usos por día'}
            value={maxUses}
            onChangeText={setMaxUses}
            keyboardType="number-pad"
          />
        )}
        <ToggleRow
          label="Sólo entrada"
          help="Desmarcado, el pase permite entrar y salir."
          value={entryOnly}
          onValueChange={setEntryOnly}
        />

        <Divider />

        <HelpTitle
          title="PIN (opcional)"
          style={styles.advancedTitle}
          help="Con PIN, el visitante lo necesita para abrir el link y ver el QR. Después de varios intentos fallidos el link se bloquea un rato. En la portería se escanea igual."
        />
        <Field
          label="PIN de 4 dígitos"
          value={pin}
          onChangeText={setPin}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
        />
      </CollapsibleSection>

      <Card>
        <Text style={ui.sectionTitle}>Resumen</Text>
        <Text style={ui.body}>{describeRule(new Date())}</Text>
        <Text style={ui.muted}>
          {unitLoading ? 'Cargando unidad…' : (unitLabel ?? 'Unidad asignada')}
        </Text>
      </Card>

      {error ? <Text style={ui.error}>{error}</Text> : null}

      <Button
        label="Crear y compartir"
        onPress={onSubmit}
        loading={submitting}
        disabled={!unitId}
      />
      {/* Cancelar como enlace de texto: el botón fantasma competía con el CTA.
          El área táctil se mantiene en ~48 px con el padding. */}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.back()}
        style={({ pressed }) => [styles.cancelLink, pressed && styles.cancelLinkPressed]}
      >
        <Text style={styles.cancelLinkText}>Cancelar</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cancelLink: {
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
  },
  cancelLinkPressed: {
    opacity: 0.6,
  },
  cancelLinkText: {
    color: colors.textMuted,
    fontSize: typography.small,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  fieldLabel: {
    color: colors.textMuted,
    fontSize: typography.small,
    fontWeight: '600',
  },
  /** Subtítulo de cada grupo dentro de Opciones avanzadas. */
  advancedTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
  },
  companionRow: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  companionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchBody: {
    flex: 1,
    gap: 2,
  },
  switchLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  switchText: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '600',
  },
  segmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  segment: {
    flexBasis: '48%',
    flexGrow: 1,
    // Sin tope, el cuarto botón estiraba hasta ocupar la fila entera al hacer
    // wrap en 390 px; así la rejilla queda siempre 2x2 pareja.
    maxWidth: 170,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    paddingVertical: spacing.md,
  },
  segmentActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  segmentText: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: colors.white,
  },
  recurrentBox: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  chipText: {
    color: colors.text,
    fontWeight: '700',
  },
  chipTextActive: {
    color: colors.white,
  },
});
