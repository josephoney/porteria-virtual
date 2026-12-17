import { useCallback, useEffect, useState } from 'react';
import { assetObjectUrl, get, patch, post, upload } from '../lib/apiClient';
import { COUNTRIES } from '../lib/countries';
import { PageHeader } from '../components/layout/PageHeader';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { HelpHint, LabelWithHelp } from '../components/ui/help-hint';
import { LogoUpload } from '../components/ui/logo-upload';
import { NativeSelect } from '../components/ui/native-select';
import { Skeleton } from '../components/ui/skeleton';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { fieldA11y, hasErrors, minLengthError, requiredError } from '../lib/form';

interface OrganizationProfile {
  id: string;
  name: string;
  slug: string;
  nit: string | null;
  phone: string | null;
  address: string | null;
  municipality: string | null;
  department: string | null;
  country: string | null;
  welcomeMessage: string | null;
  /** Days the organization keeps visitor identity in the access record. */
  retentionDays: number;
  legalRepresentativeName: string | null;
  legalRepresentativeDocument: string | null;
  legalRepresentativePhone: string | null;
  logoAssetId: string | null;
  profileCompletedAt: string | null;
}

interface RetentionRun {
  id: string;
  ranAt: string;
  retentionDays: number;
  dryRun: boolean;
  anonymizedPasses: number;
  anonymizedScans: number;
  anonymizedEntries: number;
}

interface RetentionHold {
  id: string;
  communityId: string | null;
  fromDate: string;
  toDate: string;
  reason: string;
  createdAt: string;
  expiresAt: string;
  releasedAt: string | null;
}

/** Windows the platform accepts; the API rejects anything else. */
const RETENTION_WINDOWS = [30, 60, 90] as const;

/** Muestra los 9 dígitos del NIT agrupados (900.464.667) sin alterar lo que se guarda. */
function formatNit(digits: string): string {
  return digits.replace(/^(\d{3})(\d{1,3})(\d{1,3})/, '$1.$2.$3');
}

export function MyOrganizationPage() {
  const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
  const [runs, setRuns] = useState<RetentionRun[]>([]);
  const [holds, setHolds] = useState<RetentionHold[]>([]);
  const [holdForm, setHoldForm] = useState({ fromDate: '', toDate: '', reason: '', expiresAt: '' });
  const [holdFieldErrors, setHoldFieldErrors] = useState<{
    fromDate?: string;
    toDate?: string;
    reason?: string;
    expiresAt?: string;
  }>({});
  const [creatingHold, setCreatingHold] = useState(false);
  const [holdError, setHoldError] = useState('');
  const [form, setForm] = useState({
    name: '',
    nit: '',
    phone: '',
    address: '',
    municipality: '',
    department: '',
    country: '',
    welcomeMessage: '',
    retentionDays: '30',
    legalRepresentativeName: '',
    legalRepresentativeDocument: '',
    legalRepresentativePhone: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [retentionSaving, setRetentionSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoPreview, setLogoPreview] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [savedLabel, setSavedLabel] = useState('Perfil actualizado.');
  const { refresh: refreshWorkspace } = useWorkspace();

  useEffect(() => {
    const assetId = organization?.logoAssetId;
    if (!assetId) {
      setLogoPreview('');
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;

    assetObjectUrl(assetId)
      .then((url) => {
        objectUrl = url;
        if (!cancelled) setLogoPreview(url ?? '');
      })
      .catch(() => {
        if (!cancelled) setLogoPreview('');
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [organization?.logoAssetId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [result, runsResult, holdsResult] = await Promise.all([
        get<OrganizationProfile>('/api/organizations/me'),
        get<RetentionRun[]>('/api/organizations/me/retention-runs'),
        get<RetentionHold[]>('/api/organizations/me/retention-holds'),
      ]);
      setOrganization(result.data);
      setRuns(runsResult.data);
      setHolds(holdsResult.data);
      setForm({
        name: result.data.name,
        nit: result.data.nit ?? '',
        phone: result.data.phone ?? '',
        address: result.data.address ?? '',
        municipality: result.data.municipality ?? '',
        department: result.data.department ?? '',
        country: result.data.country ?? '',
        welcomeMessage: result.data.welcomeMessage ?? '',
        retentionDays: String(result.data.retentionDays ?? 30),
        legalRepresentativeName: result.data.legalRepresentativeName ?? '',
        legalRepresentativeDocument: result.data.legalRepresentativeDocument ?? '',
        legalRepresentativePhone: result.data.legalRepresentativePhone ?? '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la organización.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadLogo(file: File) {
    setLogoUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('kind', 'organization_logo');
      formData.append('file', file);
      const result = await upload<{ id: string }>('/api/assets', formData);
      await patch('/api/organizations/me', { logoAssetId: result.data.id });
      setSaved(true);
      setSavedLabel('Perfil actualizado.');
      await load();
      refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir el logo.');
    } finally {
      setLogoUploading(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const result = await patch<OrganizationProfile>('/api/organizations/me', {
        name: form.name.trim(),
        nit: form.nit || null,
        phone: form.phone || null,
        address: form.address || null,
        municipality: form.municipality || null,
        department: form.department || null,
        country: form.country || null,
        legalRepresentativeName: form.legalRepresentativeName || null,
        legalRepresentativeDocument: form.legalRepresentativeDocument || null,
        legalRepresentativePhone: form.legalRepresentativePhone || null,
        welcomeMessage: form.welcomeMessage || null,
      });
      setOrganization(result.data);
      refreshWorkspace();
      setSaved(true);
      setSavedLabel('Perfil actualizado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el perfil.');
    } finally {
      setSaving(false);
    }
  }

  async function saveRetention(event: React.FormEvent) {
    event.preventDefault();
    setRetentionSaving(true);
    setError('');
    setSaved(false);
    try {
      const result = await patch<OrganizationProfile>('/api/organizations/me', {
        retentionDays: Number(form.retentionDays) || 30,
      });
      setOrganization(result.data);
      setSaved(true);
      setSavedLabel('Retención actualizada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la retención.');
    } finally {
      setRetentionSaving(false);
    }
  }

  async function createHold(event: React.FormEvent) {
    event.preventDefault();

    const validation = {
      fromDate: requiredError(holdForm.fromDate, 'La fecha desde'),
      toDate:
        requiredError(holdForm.toDate, 'La fecha hasta') ||
        (holdForm.fromDate && holdForm.toDate < holdForm.fromDate
          ? 'La fecha hasta no puede ser anterior a la fecha desde.'
          : ''),
      reason:
        requiredError(holdForm.reason, 'El motivo') ||
        minLengthError(holdForm.reason, 5, 'El motivo'),
      expiresAt:
        requiredError(holdForm.expiresAt, 'La fecha de vencimiento') ||
        (holdForm.expiresAt && holdForm.expiresAt < todayISO()
          ? 'El vencimiento no puede estar en el pasado.'
          : ''),
    };
    setHoldFieldErrors(validation);
    if (hasErrors(validation)) return;

    setCreatingHold(true);
    setHoldError('');
    try {
      await post('/api/organizations/me/retention-holds', {
        fromDate: holdForm.fromDate,
        toDate: holdForm.toDate,
        reason: holdForm.reason,
        expiresAt: holdForm.expiresAt,
      });
      setHoldForm({ fromDate: '', toDate: '', reason: '', expiresAt: '' });
      setHoldFieldErrors({});
      await load();
    } catch (err) {
      setHoldError(err instanceof Error ? err.message : 'No se pudo crear la preservación.');
    } finally {
      setCreatingHold(false);
    }
  }

  async function releaseHold(id: string) {
    setHoldError('');
    try {
      await post(`/api/organizations/me/retention-holds/${id}/release`, {});
      await load();
    } catch (err) {
      setHoldError(err instanceof Error ? err.message : 'No se pudo liberar la preservación.');
    }
  }

  const currentWindow = Number(form.retentionDays);
  const windowOptions = (RETENTION_WINDOWS as readonly number[]).includes(currentWindow)
    ? [...RETENTION_WINDOWS]
    : [currentWindow, ...RETENTION_WINDOWS];

  if (loading) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-6 p-6">
      <PageHeader
        title="Mi Organización"
        description="Completa los datos de contacto, legales y la bienvenida de tu organización."
      />

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {saved && (
        <p role="status" className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
          {savedLabel}
        </p>
      )}

      <div className="rounded-xl border border-border p-4">
        <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border pb-3">
          <span className="text-sm font-semibold">{form.name || organization?.name}</span>
          <span className="text-xs text-muted-foreground">
            {[form.address, form.municipality, form.department, form.country]
              .filter(Boolean)
              .join(' · ') || 'Sin dirección'}
          </span>
          {form.phone ? (
            <span className="text-xs text-muted-foreground">Tel. {form.phone}</span>
          ) : null}
          <span className="ml-auto rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
            {organization?.profileCompletedAt ? 'Perfil completo' : 'Perfil incompleto'}
          </span>
        </div>
        <form onSubmit={save} className="max-w-4xl space-y-6">
          <LogoUpload
            id="org-logo"
            label="Logo de la organización"
            previewUrl={logoPreview || null}
            hasLogo={Boolean(organization?.logoAssetId)}
            onSelect={uploadLogo}
            disabled={logoUploading}
            hint="PNG, JPG o WEBP. Máximo 500 KB. Se recomienda una imagen cuadrada."
          />

          <div className="space-y-4">
            <h2 className="text-sm font-semibold">Datos de la empresa</h2>
            <div className="max-w-[30rem] space-y-1">
              <LabelWithHelp
                htmlFor="org-name"
                label="Nombre de la organización"
                help={
                  <>
                    El slug <span className="font-mono">{organization?.slug}</span> se mantiene para
                    los enlaces existentes.
                  </>
                }
              />
              <Input
                id="org-name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                maxLength={255}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-[8rem_13rem_minmax(0,1fr)]">
              <div className="space-y-1">
                <LabelWithHelp htmlFor="org-nit" label="NIT" help="Sin dígito de verificación." />
                <Input
                  id="org-nit"
                  value={formatNit(form.nit)}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      nit: event.target.value.replace(/\D/g, '').slice(0, 9),
                    })
                  }
                  placeholder="900.464.667"
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-1">
                <LabelWithHelp
                  htmlFor="org-phone"
                  label="Teléfono"
                  help="10 dígitos + indicativo del país."
                />
                <Input
                  id="org-phone"
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  placeholder="+57 300 123 4567"
                  maxLength={20}
                  inputMode="tel"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="org-address">Dirección</Label>
                <Input
                  id="org-address"
                  value={form.address}
                  onChange={(event) => setForm({ ...form, address: event.target.value })}
                  maxLength={80}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-[12rem_9rem_12rem]">
              <div className="space-y-1">
                <Label htmlFor="org-municipality">Municipio</Label>
                <Input
                  id="org-municipality"
                  value={form.municipality}
                  onChange={(event) => setForm({ ...form, municipality: event.target.value })}
                  maxLength={30}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="org-department">Departamento</Label>
                <Input
                  id="org-department"
                  value={form.department}
                  onChange={(event) => setForm({ ...form, department: event.target.value })}
                  maxLength={15}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="org-country">País</Label>
                <NativeSelect
                  id="org-country"
                  value={form.country}
                  onChange={(event) => setForm({ ...form, country: event.target.value })}
                >
                  <option value="">Sin especificar</option>
                  {COUNTRIES.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-semibold">Representante legal</h2>
              <HelpHint label="Representante legal">
                Es un dato informativo; no necesita ser un usuario del sistema.
              </HelpHint>
            </div>
            <div className="grid gap-4 sm:grid-cols-[16rem_9rem_15rem]">
              <div className="space-y-1">
                <Label htmlFor="org-legal-name">Nombre completo</Label>
                <Input
                  id="org-legal-name"
                  value={form.legalRepresentativeName}
                  onChange={(event) =>
                    setForm({ ...form, legalRepresentativeName: event.target.value })
                  }
                  maxLength={40}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="org-legal-document">Cédula</Label>
                <Input
                  id="org-legal-document"
                  value={form.legalRepresentativeDocument}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      legalRepresentativeDocument: event.target.value.replace(/\D/g, ''),
                    })
                  }
                  maxLength={10}
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="org-legal-phone">Teléfono de contacto</Label>
                <Input
                  id="org-legal-phone"
                  value={form.legalRepresentativePhone}
                  onChange={(event) =>
                    setForm({ ...form, legalRepresentativePhone: event.target.value })
                  }
                  placeholder="+57 300 123 4567"
                  maxLength={20}
                  inputMode="tel"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="org-welcome">Mensaje de bienvenida</Label>
            <Input
              id="org-welcome"
              value={form.welcomeMessage}
              onChange={(event) => setForm({ ...form, welcomeMessage: event.target.value })}
              placeholder="Opcional"
              maxLength={160}
            />
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </form>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-4 flex items-center gap-1.5">
          <h2 className="text-sm font-bold">Retención y preservación de datos</h2>
          <HelpHint label="Retención y preservación de datos" mode="popover">
            <div className="space-y-2">
              <p>
                Define cuánto tiempo se conserva la identidad del visitante y preserva rangos
                puntuales si ocurre un incidente.
              </p>
              <p>
                Días que se conserva la identidad del visitante con nombre y documento legibles.
                Después de ese plazo la bitácora pierde al visitante completo y el pase conserva el
                nombre como constancia del residente, pero sin documento. El mínimo es 30 días
                porque una investigación de seguridad suele abrirse semanas después del hecho.
              </p>
            </div>
          </HelpHint>
        </div>

        <form onSubmit={saveRetention} className="mb-4 flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="org-retention">Retención de datos</Label>
            <NativeSelect
              id="org-retention"
              className="w-28"
              value={form.retentionDays}
              onChange={(event) => setForm({ ...form, retentionDays: event.target.value })}
            >
              {windowOptions.map((days) => (
                <option key={days} value={String(days)}>
                  {days} días
                </option>
              ))}
            </NativeSelect>
          </div>
          <Button type="submit" size="sm" disabled={retentionSaving}>
            {retentionSaving ? 'Guardando…' : 'Guardar retención'}
          </Button>
        </form>

        <div className="mb-3 flex items-center gap-1.5">
          <h3 className="text-sm font-semibold">Preservaciones</h3>
          <HelpHint label="Preservaciones" mode="popover">
            Si ocurrió un incidente, preserva el rango de fechas que lo cubre antes de que la
            retención lo anonimice. La preservación no impide la anonimización de otros días y vence
            sola en la fecha que indiques.
          </HelpHint>
        </div>

        {holds.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay preservaciones registradas.</p>
        ) : (
          <div className="mb-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="pb-2 text-left font-semibold">Desde</th>
                  <th className="pb-2 text-left font-semibold">Hasta</th>
                  <th className="pb-2 text-left font-semibold">Motivo</th>
                  <th className="pb-2 text-left font-semibold">Vence</th>
                  <th className="pb-2 text-left font-semibold">Estado</th>
                  <th className="pb-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody>
                {holds.map((hold) => {
                  const released = hold.releasedAt != null;
                  return (
                    <tr key={hold.id} className="border-t border-border">
                      <td className="py-2">{formatDay(hold.fromDate)}</td>
                      <td className="py-2">{formatDay(hold.toDate)}</td>
                      <td className="py-2">{hold.reason}</td>
                      <td className="py-2">{formatDay(hold.expiresAt.slice(0, 10))}</td>
                      <td className="py-2">
                        {released ? 'Liberada' : 'Activa'}
                        {hold.communityId == null && !released ? ' · Toda la organización' : ''}
                      </td>
                      <td className="py-2 text-right">
                        {released ? null : (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => releaseHold(hold.id)}
                          >
                            Liberar
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <form className="grid gap-3 sm:grid-cols-2" onSubmit={createHold} noValidate>
          <div className="space-y-1">
            <Label htmlFor="hold-from">Desde</Label>
            <Input
              id="hold-from"
              type="date"
              required
              value={holdForm.fromDate}
              onChange={(event) => {
                setHoldForm({ ...holdForm, fromDate: event.target.value });
                setHoldFieldErrors((current) => ({ ...current, fromDate: undefined }));
              }}
              {...fieldA11y('hold-from', holdFieldErrors.fromDate)}
            />
            {holdFieldErrors.fromDate && (
              <p id="hold-from-error" role="alert" className="text-xs text-destructive">
                {holdFieldErrors.fromDate}
              </p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="hold-to">Hasta</Label>
            <Input
              id="hold-to"
              type="date"
              required
              value={holdForm.toDate}
              onChange={(event) => {
                setHoldForm({ ...holdForm, toDate: event.target.value });
                setHoldFieldErrors((current) => ({ ...current, toDate: undefined }));
              }}
              {...fieldA11y('hold-to', holdFieldErrors.toDate)}
            />
            {holdFieldErrors.toDate && (
              <p id="hold-to-error" role="alert" className="text-xs text-destructive">
                {holdFieldErrors.toDate}
              </p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="hold-reason">Motivo</Label>
            <Input
              id="hold-reason"
              required
              minLength={5}
              value={holdForm.reason}
              onChange={(event) => {
                setHoldForm({ ...holdForm, reason: event.target.value });
                setHoldFieldErrors((current) => ({ ...current, reason: undefined }));
              }}
              placeholder="Por ejemplo: incidente del 18 de noviembre, caso 2026-114"
              {...fieldA11y('hold-reason', holdFieldErrors.reason)}
            />
            {holdFieldErrors.reason && (
              <p id="hold-reason-error" role="alert" className="text-xs text-destructive">
                {holdFieldErrors.reason}
              </p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="hold-expires">Vence</Label>
            <Input
              id="hold-expires"
              type="date"
              required
              value={holdForm.expiresAt}
              onChange={(event) => {
                setHoldForm({ ...holdForm, expiresAt: event.target.value });
                setHoldFieldErrors((current) => ({ ...current, expiresAt: undefined }));
              }}
              {...fieldA11y('hold-expires', holdFieldErrors.expiresAt)}
            />
            {holdFieldErrors.expiresAt && (
              <p id="hold-expires-error" role="alert" className="text-xs text-destructive">
                {holdFieldErrors.expiresAt}
              </p>
            )}
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="outline" disabled={creatingHold}>
              {creatingHold ? 'Creando…' : 'Preservar rango'}
            </Button>
          </div>
        </form>

        {holdError && (
          <Alert variant="destructive" className="mt-2">
            <AlertDescription>{holdError}</AlertDescription>
          </Alert>
        )}
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h2 className="mb-1 text-sm font-bold">Corridas de retención</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Cada corrida registra cuántos registros salieron de la ventana. Mientras la escritura esté
          desactivada, la corrida simula y no modifica datos.
        </p>
        {runs.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay corridas registradas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="pb-2 text-left font-semibold">Fecha</th>
                  <th className="pb-2 text-right font-semibold">Días</th>
                  <th className="pb-2 text-left font-semibold">Modo</th>
                  <th className="pb-2 text-right font-semibold">Pases</th>
                  <th className="pb-2 text-right font-semibold">Escaneos</th>
                  <th className="pb-2 text-right font-semibold">Bitácora</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.id} className="border-t border-border">
                    <td className="py-2">{new Date(run.ranAt).toLocaleString('es-CO')}</td>
                    <td className="py-2 text-right font-mono">{run.retentionDays}</td>
                    <td className="py-2">{run.dryRun ? 'Simulación' : 'Aplicada'}</td>
                    <td className="py-2 text-right font-mono">{run.anonymizedPasses}</td>
                    <td className="py-2 text-right font-mono">{run.anonymizedScans}</td>
                    <td className="py-2 text-right font-mono">{run.anonymizedEntries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/** Today in `YYYY-MM-DD`, using the browser's local day (not UTC). */
function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** `YYYY-MM-DD` (or an ISO timestamp) to a local day, without shifting the date. */
function formatDay(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}
