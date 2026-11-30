import { useEffect, useState } from 'react';
import type { GuardDetail, GuardProfile, UpdateGuardProfileDto } from '@porteria/shared';

import { get, patch } from '../../lib/apiClient';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

const FIELDS: Array<[keyof UpdateGuardProfileDto, string]> = [
  ['bloodType', 'RH'],
  ['supervisorName', 'Jefe'],
  ['supervisorPhone', 'Teléfono del jefe'],
  ['emergencyContactName', 'Contacto de emergencia'],
  ['emergencyContactPhone', 'Teléfono de emergencia'],
];

export function GuardProfileCard({
  communityId,
  personId,
}: {
  communityId: string;
  personId: string;
}) {
  const [detail, setDetail] = useState<GuardDetail | null>(null);
  const [form, setForm] = useState<UpdateGuardProfileDto>({});
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    get<GuardDetail>(`/api/communities/${communityId}/guards/${personId}`)
      .then((result) => !cancelled && setDetail(result.data))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Error'));
    return () => {
      cancelled = true;
    };
  }, [communityId, personId]);

  function startEdit() {
    if (!detail) return;
    setForm({
      bloodType: detail.profile.bloodType,
      supervisorName: detail.profile.supervisorName,
      supervisorPhone: detail.profile.supervisorPhone,
      emergencyContactName: detail.profile.emergencyContactName,
      emergencyContactPhone: detail.profile.emergencyContactPhone,
    });
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    try {
      const result = await patch<GuardProfile>(
        `/api/communities/${communityId}/guards/${personId}/profile`,
        form,
      );
      setDetail((current) => (current ? { ...current, profile: result.data } : current));
      setEditing(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el perfil.');
    } finally {
      setSaving(false);
    }
  }

  if (!detail) {
    return <p className="text-sm text-muted-foreground">{error ?? 'Cargando perfil…'}</p>;
  }

  return (
    <div className="space-y-2 text-sm">
      {!editing ? (
        <>
          <p>
            <span className="text-muted-foreground">Cédula:</span>{' '}
            {detail.profile.documentNumber ?? '—'}
          </p>
          <p>
            <span className="text-muted-foreground">Teléfono:</span> {detail.profile.phone ?? '—'}
          </p>
          <p>
            <span className="text-muted-foreground">RH:</span> {detail.profile.bloodType ?? '—'}
          </p>
          <p>
            <span className="text-muted-foreground">Jefe:</span>{' '}
            {detail.profile.supervisorName ?? '—'}
          </p>
          <p>
            <span className="text-muted-foreground">Emergencia:</span>{' '}
            {detail.profile.emergencyContactName ?? '—'}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={startEdit}>
            Completar perfil
          </Button>
        </>
      ) : (
        <div className="space-y-2">
          {FIELDS.map(([key, label]) => (
            <div key={key} className="space-y-1">
              <Label htmlFor={`self-${key}`}>{label}</Label>
              <Input
                id={`self-${key}`}
                value={form[key] ?? ''}
                onChange={(event) =>
                  setForm((current) => ({ ...current, [key]: event.target.value || null }))
                }
              />
            </div>
          ))}
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={() => void save()} disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
