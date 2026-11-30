import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  GuardDetail,
  GuardProfile,
  GuardRosterItem,
  GuardRosterResponse,
  UpdateGuardProfileDto,
} from '@porteria/shared';

import { useAuth } from '../../contexts/AuthContext';
import { get, patch } from '../../lib/apiClient';
import { useBitacoraStream } from '../../lib/use-bitacora-stream';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Skeleton } from '../ui/skeleton';
import { AccessBitacoraView } from '../admin/AccessBitacoraView';
import { PageHeader } from '../layout/PageHeader';

interface CommunityOption {
  id: string;
  name: string;
}

interface AccessPointRow {
  id: string;
  name: string;
  active: boolean;
}

function formatDateTime(value: string | Date | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
}

function formatTime(value: string | Date | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

function rosterLabel(item: GuardRosterItem): string {
  if (item.atThisAccess) return `Activo · entrada ${formatTime(item.startedAt)}`;
  if (item.onShift && item.otherAccessName) return `En otro acceso: ${item.otherAccessName}`;
  if (item.endedAt) {
    return `Turno cerrado ${formatTime(item.startedAt)} – ${formatTime(item.endedAt)}`;
  }
  return 'Sin turno hoy';
}

export function GuardOperationsView() {
  const { activeMembership } = useAuth();
  const role = activeMembership?.role ?? '';
  const canPickCommunity = role === 'org_admin' || role === 'platform_admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const [communities, setCommunities] = useState<CommunityOption[]>([]);
  const [communityId, setCommunityId] = useState<string | null>(
    searchParams.get('community') ?? activeMembership?.communityId ?? null,
  );
  const [accessPoints, setAccessPoints] = useState<AccessPointRow[]>([]);
  const [accessPointId, setAccessPointId] = useState(searchParams.get('access') ?? '');
  const [roster, setRoster] = useState<GuardRosterResponse | null>(null);
  const [expanded, setExpanded] = useState<GuardRosterItem | null>(null);
  const [detail, setDetail] = useState<GuardDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [logTab, setLogTab] = useState<'access' | 'shifts'>('access');
  const [form, setForm] = useState<UpdateGuardProfileDto>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canPickCommunity || activeMembership?.communityId) return;
    let cancelled = false;
    get<CommunityOption[]>('/api/communities')
      .then((result) => {
        if (cancelled) return;
        setCommunities(result.data);
        setCommunityId((current) => current ?? result.data[0]?.id ?? null);
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Error'));
    return () => {
      cancelled = true;
    };
  }, [canPickCommunity, activeMembership?.communityId]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (communityId) next.set('community', communityId);
    else next.delete('community');
    if (accessPointId) next.set('access', accessPointId);
    else next.delete('access');
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [communityId, accessPointId, searchParams, setSearchParams]);

  useEffect(() => {
    if (!communityId) return;
    let cancelled = false;
    get<{ items: AccessPointRow[] }>(
      `/api/communities/${communityId}/access-points?includeInactive=true`,
    )
      .then((result) => {
        if (cancelled) return;
        const active = result.data.items.filter((item) => item.active);
        setAccessPoints(active);
        setAccessPointId((current) =>
          current && active.some((item) => item.id === current) ? current : (active[0]?.id ?? ''),
        );
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Error'));
    return () => {
      cancelled = true;
    };
  }, [communityId]);

  const loadRoster = useCallback(async () => {
    if (!communityId || !accessPointId) {
      setRoster(null);
      return;
    }
    try {
      const result = await get<GuardRosterResponse>(
        `/api/communities/${communityId}/access-points/${accessPointId}/guard-roster`,
      );
      setRoster(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el roster.');
    }
  }, [communityId, accessPointId]);

  useEffect(() => {
    void loadRoster();
  }, [loadRoster]);

  // El turno del guardia se abre y se cierra desde la app; el stream de la
  // bitácora avisa de `shift_start`/`shift_end` y refresca el roster sin esperar
  // a que el admin recargue.
  useBitacoraStream({
    communityId,
    enabled: Boolean(communityId && accessPointId),
    onEntry: (event) => {
      if (!event.type.startsWith('shift_')) return;
      void loadRoster();
    },
  });

  // Respaldo por si el stream se cae o la pestaña estuvo dormida.
  useEffect(() => {
    if (!communityId || !accessPointId) return;
    const refresh = () => {
      if (document.visibilityState === 'visible') void loadRoster();
    };
    const timer = window.setInterval(refresh, 15_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [communityId, accessPointId, loadRoster]);

  async function openDetail(item: GuardRosterItem) {
    if (!communityId) return;
    setExpanded(item);
    setDetail(null);
    setDetailLoading(true);
    setEditing(false);
    try {
      const result = await get<GuardDetail>(
        `/api/communities/${communityId}/guards/${item.personId}`,
      );
      setDetail(result.data);
      setForm({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el guardia.');
    } finally {
      setDetailLoading(false);
    }
  }

  async function saveProfile() {
    if (!communityId || !detail) return;
    setSaving(true);
    try {
      const result = await patch<GuardProfile>(
        `/api/communities/${communityId}/guards/${detail.profile.personId}/profile`,
        form,
      );
      setDetail({ ...detail, profile: result.data });
      setEditing(false);
      setForm({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el perfil.');
    } finally {
      setSaving(false);
    }
  }

  const date = roster?.date ?? new Date().toISOString().slice(0, 10);

  return (
    <div className="p-6 space-y-6 overflow-y-auto">
      <PageHeader title="Guardia" description="Actividad del día de los guardias" />
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          {canPickCommunity && !activeMembership?.communityId && (
            <div className="space-y-1">
              <Label>Comunidad</Label>
              <Select
                value={communityId ?? ''}
                onValueChange={(value) => {
                  setCommunityId(value);
                  setAccessPointId('');
                }}
              >
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="Selecciona una comunidad" />
                </SelectTrigger>
                <SelectContent>
                  {communities.map((community) => (
                    <SelectItem key={community.id} value={community.id}>
                      {community.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-1">
            <Label>Acceso</Label>
            <Select
              value={accessPointId}
              onValueChange={setAccessPointId}
              disabled={accessPoints.length === 0}
            >
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Selecciona un acceso" />
              </SelectTrigger>
              <SelectContent>
                {accessPoints.map((accessPoint) => (
                  <SelectItem key={accessPoint.id} value={accessPoint.id}>
                    {accessPoint.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" onClick={() => void loadRoster()}>
            Actualizar
          </Button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Turnos del día</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {roster === null ? (
              <Skeleton className="h-16 w-full" />
            ) : roster.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay guardias asignados a este acceso.
              </p>
            ) : (
              roster.items.map((item) => (
                <button
                  key={item.personId}
                  type="button"
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border px-3 py-2 text-left transition hover:bg-muted/50"
                  onClick={() => void openDetail(item)}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={`size-2.5 shrink-0 rounded-full ${
                        item.atThisAccess
                          ? 'guard-breathe bg-emerald-500'
                          : item.onShift
                            ? 'bg-amber-500'
                            : 'bg-muted-foreground/40'
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{item.personName}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {rosterLabel(item)}
                      </span>
                    </span>
                  </span>
                  {item.atThisAccess ? (
                    <Badge variant="success">Activo</Badge>
                  ) : item.onShift ? (
                    <Badge variant="warning">En otro acceso</Badge>
                  ) : (
                    <Badge variant="secondary">Sin turno</Badge>
                  )}
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Bitácora de hoy</h2>
            <div className="flex gap-1 rounded-full bg-muted p-1">
              <Button
                type="button"
                size="sm"
                variant={logTab === 'access' ? 'default' : 'ghost'}
                onClick={() => setLogTab('access')}
              >
                Ingresos y salidas
              </Button>
              <Button
                type="button"
                size="sm"
                variant={logTab === 'shifts' ? 'default' : 'ghost'}
                onClick={() => setLogTab('shifts')}
              >
                Turnos
              </Button>
            </div>
          </div>
          {communityId && accessPointId ? (
            <AccessBitacoraView
              key={`${accessPointId}-${date}-${logTab}`}
              communityId={communityId}
              accessPointId={accessPointId}
              compact
              includeShifts={false}
              types={logTab === 'shifts' ? 'shift_start,shift_end' : undefined}
              shiftOnly={logTab === 'shifts'}
              defaultFrom={date}
              defaultTo={date}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Selecciona un acceso para ver su bitácora.
            </p>
          )}
        </div>
      </div>

      <Dialog
        open={Boolean(expanded)}
        onOpenChange={(open) => {
          if (!open) {
            setExpanded(null);
            setDetail(null);
          }
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{expanded?.personName ?? 'Guardia'}</DialogTitle>
            <DialogDescription>
              {detail?.assignedAccessPointName ?? 'Sin puesto asignado'}
            </DialogDescription>
          </DialogHeader>
          {detailLoading || !detail ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <Field
                  label="Nombre"
                  value={`${detail.profile.firstName} ${detail.profile.lastName}`}
                />
                <Field label="Cédula" value={detail.profile.documentNumber ?? '—'} />
                <Field label="Teléfono" value={detail.profile.phone ?? '—'} />
                <Field label="Correo" value={detail.profile.email ?? '—'} />
                <Field label="RH" value={detail.profile.bloodType ?? '—'} />
                <Field label="Jefe" value={detail.profile.supervisorName ?? '—'} />
                <Field label="Teléfono jefe" value={detail.profile.supervisorPhone ?? '—'} />
                <Field label="Emergencia" value={detail.profile.emergencyContactName ?? '—'} />
                <Field
                  label="Teléfono emergencia"
                  value={detail.profile.emergencyContactPhone ?? '—'}
                />
              </div>

              {!editing ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditing(true);
                    setForm({
                      bloodType: detail.profile.bloodType,
                      supervisorName: detail.profile.supervisorName,
                      supervisorPhone: detail.profile.supervisorPhone,
                      emergencyContactName: detail.profile.emergencyContactName,
                      emergencyContactPhone: detail.profile.emergencyContactPhone,
                    });
                  }}
                >
                  Editar perfil
                </Button>
              ) : (
                <div className="space-y-2 rounded-2xl border border-border p-3">
                  {(
                    [
                      ['bloodType', 'RH'],
                      ['supervisorName', 'Jefe'],
                      ['supervisorPhone', 'Teléfono del jefe'],
                      ['emergencyContactName', 'Contacto de emergencia'],
                      ['emergencyContactPhone', 'Teléfono de emergencia'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="space-y-1">
                      <Label htmlFor={`profile-${key}`}>{label}</Label>
                      <Input
                        id={`profile-${key}`}
                        value={form[key] ?? ''}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, [key]: event.target.value || null }))
                        }
                      />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Button type="button" onClick={() => void saveProfile()} disabled={saving}>
                      {saving ? 'Guardando…' : 'Guardar'}
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Turnos de hoy
                </p>
                {detail.shiftsToday.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sin turnos hoy.</p>
                ) : (
                  detail.shiftsToday.map((shift) => (
                    <p key={shift.id} className="text-sm">
                      {shift.accessPointName ?? '—'} · {formatDateTime(shift.startedAt)} →{' '}
                      {shift.endedAt ? formatDateTime(shift.endedAt) : 'En curso'}
                    </p>
                  ))
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-muted-foreground">{label}:</p>
      <p className="truncate" title={value}>
        {value}
      </p>
    </div>
  );
}
