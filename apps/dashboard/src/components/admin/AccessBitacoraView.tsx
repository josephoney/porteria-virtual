import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { RiCameraLine, RiNewspaperLine, RiStickyNoteLine } from '@remixicon/react';
import { ApiError, get, post } from '../../lib/apiClient';
import { useBitacoraStream } from '../../lib/use-bitacora-stream';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Input } from '../ui/input';
import { HelpHint } from '../ui/help-hint';
import { Label } from '../ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Skeleton } from '../ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { DetailField, DetailGrid } from '../ui/detail-field';
import { accessReasonLabels } from '../../lib/access-reasons';
import { ScanEvidence } from './ScanEvidence';

interface CommunityOption {
  id: string;
  name: string;
}

interface AccessPointOption {
  id: string;
  name: string;
  active: boolean;
}

interface GuardOption {
  id: string;
  name: string;
}

type BitacoraResultValue = 'authorized' | 'denied' | 'code_failure' | 'observation';

type SortField =
  | 'date'
  | 'person'
  | 'guard'
  | 'authorizer'
  | 'destination'
  | 'accessPoint'
  | 'community';

interface BitacoraEntryRow {
  id: string;
  communityId: string;
  communityName: string | null;
  accessPointId: string;
  accessPointName: string;
  destinationLocationUnitId: string | null;
  destinationPath: string | null;
  authorizedByPersonId: string | null;
  authorizedByName: string | null;
  authorizedByUnitPath: string | null;
  authorizedByDocument: string | null;
  authorizedByPhone: string | null;
  authorizedByEmail: string | null;
  shiftId: string | null;
  type: string;
  result: BitacoraResultValue;
  source: string;
  guardPersonId: string | null;
  guardName: string | null;
  authorName: string | null;
  passId: string | null;
  passScanId: string | null;
  summary: string;
  missingExitAlert?: boolean;
  details: Record<string, unknown>;
  commentCount: number;
  passType?: string | null;
  passUsage?: { used: number; max: number } | null;
  passWindow?: string | null;
  passDurationSeconds?: number | null;
  newsCount: number;
  photoCount: number;
  createdAt: string;
}

interface BitacoraCommentRow {
  id: string;
  authorName: string | null;
  body: string;
  createdAt: string;
}

interface BitacoraDetail extends BitacoraEntryRow {
  comments: BitacoraCommentRow[];
  consent?: {
    acceptedAt: string | null;
    mode: string | null;
    policyVersion: string | null;
  } | null;
  /** Alerta de salida pendiente abierta para el pase de la entrada. */
  alertId?: string | null;
}

/** How often the board asks whether a new movement was recorded. */
// Events arrive through the stream; this is only the fallback in case one is
// missed, so it can be slow.
const BITACORA_POLL_MS = 30_000;

interface AccessBitacoraViewProps {
  communityId?: string | null;
  accessPointId?: string | null;
  compact?: boolean;
  /** Ocupa el alto disponible y deja el scroll solo en la tabla. */
  fill?: boolean;
  /** Rango inicial del día (YYYY-MM-DD) para la vista diaria. */
  defaultFrom?: string;
  defaultTo?: string;
  /** Incluye los eventos de turno además de las visitas. */
  includeShifts?: boolean;
  /** Fija los tipos exactos (coma separada); oculta el selector de tipo. */
  types?: string;
  /** Oculta las columnas de visitante (persona, vehículo, autorizó, destino). */
  shiftOnly?: boolean;
  /**
   * Bump this value to refetch the current page. It is a deliberate retrigger:
   * the filters and the pagination stay where the user left them, unlike a
   * remount, which would reset them.
   */
  refreshToken?: number;
  /**
   * Ask the server periodically whether a new movement was recorded. Off by
   * default: the guard panel already polls its own way, and only standalone
   * boards (analysis) need it.
   */
  poll?: boolean;
}

const typeLabels: Record<string, string> = {
  pass_entry: 'Ingresó',
  pass_exit: 'Salió',
  pass_rejected: 'Rechazo',
  scan_denied: 'Escaneo denegado',
  shift_start: 'Inicio de turno',
  shift_end: 'Fin de turno',
  manual: 'Manual',
};

const MOVE_ACTION_LABEL: Record<string, string> = {
  pass_entry: 'Ingresó',
  pass_exit: 'Salió',
  pass_rejected: 'Denegado',
  scan_denied: 'Denegado',
  manual: 'Novedad',
  shift_start: 'Inicio de turno',
  shift_end: 'Fin de turno',
};

function controlActionLabel(entry: { type: string; result: BitacoraResultValue }): string {
  if (entry.type === 'pass_entry') {
    return entry.result === 'authorized' ? 'Ingreso aprobado' : 'Ingreso rechazado';
  }
  if (entry.type === 'pass_exit') {
    return entry.result === 'authorized' ? 'Salida registrada' : 'Salida rechazada';
  }
  if (entry.type === 'pass_rejected' || entry.type === 'scan_denied') {
    return 'Ingreso rechazado';
  }
  if (entry.type === 'manual') return 'Novedad registrada';
  return 'Turno registrado';
}

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours} h ${String(minutes).padStart(2, '0')} min`;
  if (minutes > 0) return `${minutes} min`;
  return `${total} s`;
}

const PASS_TYPE_LABEL: Record<string, string> = {
  entry_only: 'Solo entrada',
  entry_exit: 'Entrada y salida',
  entry_exit_recurring: 'Entrada y salida recurrente',
};

/**
 * The board never shows the shift events: shifts have their own tab and their
 * start and end entries only duplicated that table. Everything else stays,
 * including the manual notes the guard writes during the shift.
 */
const HIDDEN_EVENT_TYPES = ['shift_start', 'shift_end'];

/**
 * The type filter applies the exclusion on every request and narrows to one
 * single event type when the user picks one. The exclusion travels as a comma
 * separated list because the API takes one type per request.
 */
function applyTypeFilter(
  params: URLSearchParams,
  type: string,
  includeShifts = false,
  types?: string,
) {
  if (types) {
    params.set('types', types);
    return;
  }
  if (!includeShifts) params.set('excludeTypes', HIDDEN_EVENT_TYPES.join(','));
  if (type !== 'all') params.set('type', type);
}

/** The shift events are hidden on this tab, so they are not offered either. */
const selectableTypeLabels = Object.entries(typeLabels).filter(
  ([value]) => !HIDDEN_EVENT_TYPES.includes(value),
);

/** Resultado legible: siempre etiqueta + ícono, nunca solo color. */
const resultConfig: Record<
  BitacoraResultValue,
  {
    label: string;
    variant: 'success' | 'default' | 'secondary' | 'warning' | 'destructive' | 'outline';
  }
> = {
  authorized: { label: 'Autorizado', variant: 'success' },
  denied: { label: 'Denegado', variant: 'destructive' },
  code_failure: { label: 'Falla de código', variant: 'warning' },
  observation: { label: 'Observación', variant: 'secondary' },
};

const resultOptions: Array<{ value: BitacoraResultValue | 'all'; label: string }> = [
  { value: 'all', label: 'Todos los resultados' },
  { value: 'authorized', label: 'Autorizado' },
  { value: 'denied', label: 'Denegado' },
  { value: 'code_failure', label: 'Falla de código' },
  { value: 'observation', label: 'Observación' },
];

function ResultIcon({ result }: { result: BitacoraResultValue }) {
  if (result === 'authorized') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m5 12 4 4L19 6" />
      </svg>
    );
  }
  if (result === 'denied') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    );
  }
  if (result === 'code_failure') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 4h16v16H4z" />
      <path d="M8 9h8M8 13h6" />
    </svg>
  );
}

/** Acción del registro para el badge de la columna Observación. */
function actionBadge(
  type: string,
): { label: string; variant: 'success' | 'secondary' | 'destructive' } | null {
  if (type === 'pass_entry') return { label: 'Ingresó', variant: 'success' };
  if (type === 'pass_exit') return { label: 'Salió', variant: 'secondary' };
  if (type === 'pass_rejected' || type === 'scan_denied') {
    return { label: 'Rechazado', variant: 'destructive' };
  }
  return null;
}

function NoteCounters({ entry }: { entry: BitacoraEntryRow }) {
  const label = (value: number, singular: string, plural: string) =>
    `${value} ${value === 1 ? singular : plural}`;

  return (
    <div className="flex items-center justify-start gap-2 text-[11px] text-muted-foreground">
      <span
        className="inline-flex items-center gap-1"
        title={label(entry.commentCount, 'comentario', 'comentarios')}
      >
        <RiStickyNoteLine className="size-3.5" aria-hidden /> {entry.commentCount}
      </span>
      <span
        className="inline-flex items-center gap-1"
        title={label(entry.newsCount, 'novedad', 'novedades')}
      >
        <RiNewspaperLine className="size-3.5" aria-hidden /> {entry.newsCount}
      </span>
      <span
        className="inline-flex items-center gap-1"
        title={label(entry.photoCount, 'foto', 'fotos')}
      >
        <RiCameraLine className="size-3.5" aria-hidden /> {entry.photoCount}
      </span>
    </div>
  );
}

function InlineField({
  label,
  value,
  span,
}: {
  label: string;
  value?: ReactNode;
  span?: 'half' | 'full';
}) {
  return <DetailField label={label} value={value} span={span} inline />;
}

function SortableHead({
  label,
  field,
  activeSort,
  dir,
  onSort,
  className,
  style,
}: {
  label: string;
  field: SortField;
  activeSort: SortField;
  dir: 'asc' | 'desc';
  onSort: (field: SortField) => void;
  className?: string;
  style?: CSSProperties;
}) {
  const active = activeSort === field;
  return (
    <TableHead
      className={className}
      style={style}
      aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex w-full items-center gap-1 text-left font-semibold uppercase tracking-wide hover:text-foreground"
      >
        {label}
        <span aria-hidden className={active ? '' : 'opacity-30'}>
          {active ? (dir === 'asc' ? '↑' : '↓') : '↕'}
        </span>
      </button>
    </TableHead>
  );
}
/** ¿La fila inicia un par entrada/salida del mismo pase? */
function byCreatedAtAsc(a: BitacoraEntryRow, b: BitacoraEntryRow): number {
  return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
}
function startsUsePair(items: BitacoraEntryRow[], index: number, dir: 'asc' | 'desc'): boolean {
  const row = items[index];
  const next = items[index + 1];
  if (!row.passId || !next || next.passId !== row.passId) return false;
  if (dir === 'desc') return row.type === 'pass_exit' && next.type === 'pass_entry';
  return row.type === 'pass_entry' && next.type === 'pass_exit';
}
function ResultBadge({ result }: { result: BitacoraResultValue }) {
  const config = resultConfig[result] ?? resultConfig.observation;
  return (
    <Badge variant={config.variant}>
      <ResultIcon result={result} />
      {config.label}
    </Badge>
  );
}

function entryVisitorName(entry: BitacoraEntryRow): string | null {
  const details = asRecord(entry.details);
  const visitor = asRecord(details?.visitor);
  return (
    [readText(visitor?.firstName), readText(visitor?.lastName)].filter(Boolean).join(' ') || null
  );
}

function entryVehicle(entry: BitacoraEntryRow): string | null {
  return readText(asRecord(entry.details)?.vehiclePlate);
}

/** Valor del selector que representa "todas las comunidades del alcance". */
const ALL_COMMUNITIES = 'all';

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado.';
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDay(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

/** The `details` payload is free-form JSON: read it defensively. */
function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function technicalJson(value: unknown): string {
  try {
    return JSON.stringify(value ?? {}, null, 2) ?? '{}';
  } catch {
    return 'No se pudieron mostrar los detalles técnicos.';
  }
}

/** Reason codes the scan flow stores in `details.reason`, shared with reports. */
const reasonLabels = accessReasonLabels;

export function AccessBitacoraView({
  communityId: fixedCommunityId,
  accessPointId: fixedAccessPointId,
  compact = false,
  refreshToken = 0,
  poll = false,
  fill = false,
  defaultFrom,
  defaultTo,
  includeShifts = false,
  types,
  shiftOnly = false,
}: AccessBitacoraViewProps) {
  const { user, activeMembership } = useAuth();
  const isOrgAdmin = activeMembership?.role === 'org_admin';
  const isPlatformContext = Boolean(user?.isPlatformAdmin && activeMembership?.id === 'platform');
  const canPickCommunity = !fixedCommunityId && (isOrgAdmin || isPlatformContext);
  const canAddManual =
    !isPlatformContext &&
    ['org_admin', 'community_admin', 'guard'].includes(activeMembership?.role ?? '');
  const [communities, setCommunities] = useState<CommunityOption[]>([]);
  const [communityFilter, setCommunityFilter] = useState<string>(
    fixedCommunityId ?? activeMembership?.communityId ?? ALL_COMMUNITIES,
  );
  const [accessPoints, setAccessPoints] = useState<AccessPointOption[]>([]);
  const [accessPointId, setAccessPointId] = useState<string>(fixedAccessPointId ?? 'all');
  const [type, setType] = useState<string>('all');
  const [result, setResult] = useState<BitacoraResultValue | 'all'>('all');
  const [guards, setGuards] = useState<GuardOption[]>([]);
  const [guardId, setGuardId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [queryText, setQueryText] = useState('');
  const [from, setFrom] = useState(defaultFrom ?? '');
  const [to, setTo] = useState(defaultTo ?? '');
  const [sort, setSort] = useState<SortField>('date');
  const [dir, setDir] = useState<'asc' | 'desc'>('desc');
  const [group, setGroup] = useState(false);
  const [groupNotice, setGroupNotice] = useState(false);
  const [items, setItems] = useState<BitacoraEntryRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  /** Last total seen by the poll, used to tell "nothing new" from "new row". */
  const lastTotal = useRef<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<BitacoraDetail | null>(null);
  /** Motivo con el que se cierra una alerta de salida pendiente. */
  const [alertNote, setAlertNote] = useState('');
  const [alertError, setAlertError] = useState('');
  const [resolvingAlert, setResolvingAlert] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailTab, setDetailTab] = useState('details');
  const [detailLoading, setDetailLoading] = useState(false);
  const [comment, setComment] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualSaving, setManualSaving] = useState(false);
  const [manualAccessPointId, setManualAccessPointId] = useState('');
  const [manualSummary, setManualSummary] = useState('');
  const [manualDetails, setManualDetails] = useState('');

  const [pageSize, setPageSize] = useState(10);

  // La búsqueda global espera a que el usuario deje de teclear.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQueryText(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  // `null` means "todas las comunidades del alcance": plataforma ve todas y
  // org_admin ve las de su organización.
  const communityId = communityFilter === ALL_COMMUNITIES ? null : communityFilter;

  useEffect(() => {
    setCommunityFilter(fixedCommunityId ?? activeMembership?.communityId ?? ALL_COMMUNITIES);
  }, [fixedCommunityId, activeMembership?.communityId]);

  useEffect(() => {
    setAccessPointId(fixedAccessPointId ?? 'all');
  }, [fixedAccessPointId]);

  useEffect(() => {
    if (!canPickCommunity) return;
    let cancelled = false;
    const request = isPlatformContext
      ? get<{ data: CommunityOption[] }>('/api/platform/communities?pageSize=100').then(
          (response) => response.data.data,
        )
      : get<CommunityOption[]>('/api/communities').then((response) => response.data);
    request
      .then((result) => {
        if (!cancelled) setCommunities(result);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [canPickCommunity, isPlatformContext]);

  useEffect(() => {
    if (!communityId) {
      setAccessPoints([]);
      return;
    }
    let cancelled = false;
    const includeInactive = isOrgAdmin || isPlatformContext ? 'true' : 'false';
    get<{ items: AccessPointOption[] }>(
      `/api/communities/${communityId}/access-points?includeInactive=${includeInactive}`,
    )
      .then((result) => {
        if (!cancelled) setAccessPoints(result.data.items);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [communityId, isOrgAdmin, isPlatformContext]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (communityId) params.set('communityId', communityId);
    const search = params.toString();
    get<{ items: GuardOption[] }>(`/api/bitacora/guards${search ? `?${search}` : ''}`)
      .then((result) => {
        if (!cancelled) setGuards(result.data.items);
      })
      .catch(() => {
        // The filter is optional: a failure must not block the log.
        if (!cancelled) setGuards([]);
      });
    return () => {
      cancelled = true;
    };
  }, [communityId]);

  function changeSort(field: SortField) {
    setGroup(false);
    setGroupNotice(false);
    if (field === sort) {
      setDir(dir === 'asc' ? 'desc' : 'asc');
    } else {
      setSort(field);
      setDir(field === 'date' ? 'desc' : 'asc');
    }
    setPage(1);
  }

  function toggleGroup(checked: boolean) {
    setGroup(checked);
    setPage(1);
    if (!checked) {
      setGroupNotice(false);
      return;
    }
    if (sort !== 'date') {
      setSort('date');
      setGroupNotice(true);
    }
  }

  const buildQueryParams = useCallback(
    (pageValue: number, pageSizeValue: number) => {
      const params = new URLSearchParams({
        page: String(pageValue),
        pageSize: String(pageSizeValue),
      });
      if (communityId) params.set('communityId', communityId);
      if (accessPointId !== 'all') params.set('accessPointId', accessPointId);
      if (guardId !== 'all') params.set('guardId', guardId);
      if (queryText) params.set('q', queryText);
      if (result !== 'all') params.set('result', result);
      applyTypeFilter(params, type, includeShifts, types);
      if (from) params.set('from', new Date(`${from}T00:00:00`).toISOString());
      if (to) params.set('to', new Date(`${to}T23:59:59`).toISOString());
      params.set('sort', group ? 'date' : sort);
      params.set('dir', dir);
      params.set('group', group ? 'pass' : 'none');
      return params;
    },
    [
      communityId,
      accessPointId,
      guardId,
      result,
      type,
      from,
      to,
      sort,
      dir,
      group,
      includeShifts,
      types,
      queryText,
    ],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = buildQueryParams(page, pageSize);
    try {
      const result = await get<{
        items: BitacoraEntryRow[];
        total: number;
        page: number;
        pageSize: number;
      }>(`/api/bitacora?${params.toString()}`);
      setItems(result.data.items);
      setTotal(result.data.total);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams, page, pageSize]);

  useEffect(() => {
    load();
    // `refreshToken` intentionally retriggers the fetch: the parent asks for
    // fresh rows after an action taken outside this component.
  }, [load, refreshToken]);

  /**
   * This board is written by the guard app, so the only way to notice a new
   * movement is to ask. Fetching the page itself would move ~13 KB per tick;
   * asking for a single row costs ~685 bytes and only triggers the real fetch
   * when the total changed.
   */
  useEffect(() => {
    if (!poll) return;
    let cancelled = false;
    // Changing filters means a different table: start from a clean baseline so
    // the first probe is not mistaken for "something happened".
    lastTotal.current = null;

    async function check() {
      if (document.visibilityState !== 'visible') return;
      const params = buildQueryParams(1, 1);
      try {
        const result = await get<{ total: number }>(`/api/bitacora?${params.toString()}`);
        if (cancelled) return;
        const next = result.data.total;
        if (lastTotal.current !== null && next !== lastTotal.current) {
          await load();
        }
        lastTotal.current = next;
      } catch {
        // A failed probe is not worth a banner: the next tick retries.
      }
    }

    void check();
    const timer = window.setInterval(() => {
      void check();
    }, BITACORA_POLL_MS);
    // Coming back to the tab should feel instant, not wait for the tick.
    document.addEventListener('visibilitychange', check);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [poll, buildQueryParams, load]);

  /**
   * Live updates: every new entry of the community reloads the visible page, so
   * the table reacts to a scan or a shift change without waiting for the fallback
   * poll below.
   */
  useBitacoraStream({
    communityId,
    onEntry: () => {
      void load();
    },
  });

  const displayItems = useMemo(() => {
    if (!group) return items;

    const result: BitacoraEntryRow[] = [];
    let index = 0;

    while (index < items.length) {
      const key = items[index].passId ?? items[index].id;
      const rows: BitacoraEntryRow[] = [];
      while (index < items.length && (items[index].passId ?? items[index].id) === key) {
        rows.push(items[index]);
        index += 1;
      }

      const entries = rows.filter((row) => row.type === 'pass_entry').sort(byCreatedAtAsc);
      const exits = rows.filter((row) => row.type === 'pass_exit').sort(byCreatedAtAsc);
      const others = rows.filter((row) => row.type !== 'pass_entry' && row.type !== 'pass_exit');

      const pairCount = Math.min(entries.length, exits.length);
      const pairs: Array<[BitacoraEntryRow, BitacoraEntryRow]> = [];
      for (let i = 0; i < pairCount; i += 1) pairs.push([entries[i], exits[i]]);
      const pairedIds = new Set(pairs.flatMap((pair) => [pair[0].id, pair[1].id]));
      const leftovers = rows.filter(
        (row) => !pairedIds.has(row.id) && (row.type === 'pass_entry' || row.type === 'pass_exit'),
      );

      const pairTime = (pair: [BitacoraEntryRow, BitacoraEntryRow]) =>
        dir === 'desc'
          ? Math.max(...pair.map((row) => new Date(row.createdAt).getTime()))
          : Math.min(...pair.map((row) => new Date(row.createdAt).getTime()));
      pairs.sort((a, b) =>
        dir === 'desc' ? pairTime(b) - pairTime(a) : pairTime(a) - pairTime(b),
      );

      for (const pair of pairs) {
        result.push(...(dir === 'desc' ? [pair[1], pair[0]] : [pair[0], pair[1]]));
      }

      const rest = [...leftovers, ...others].sort((a, b) =>
        dir === 'desc' ? byCreatedAtAsc(b, a) : byCreatedAtAsc(a, b),
      );
      result.push(...rest);
    }

    return result;
  }, [items, group, dir]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // Records can disappear while a page is open (a filter change, or the poll
  // noticing a different total). Landing on page 7 of 4 shows an empty table with
  // no way forward, so fall back to the last page that still exists.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const activeAccessPoints = useMemo(
    () => accessPoints.filter((item) => item.active),
    [accessPoints],
  );
  // La columna de comunidad solo aporta cuando la bitácora es global o abarca
  // más de una comunidad.
  const showCommunity = communityId === null;

  const selectedDetails = asRecord(selected?.details);
  const selectedVisitor = asRecord(selectedDetails?.visitor);
  const selectedVisitorName =
    [readText(selectedVisitor?.firstName), readText(selectedVisitor?.lastName)]
      .filter(Boolean)
      .join(' ') || null;
  const selectedVisitorDocument = readText(selectedVisitor?.document);
  const selectedDetailDestination = readText(selectedDetails?.destinationName);
  const selectedReason = readText(selectedDetails?.reason);
  const selectedGuardNote = readText(selectedDetails?.note);
  const selectedReasonLabel = selectedReason
    ? selectedReason === selectedGuardNote
      ? 'Denegado por el guardia (ver novedad)'
      : (reasonLabels[selectedReason] ?? selectedReason)
    : null;
  const selectedRule = readText(selectedDetails?.rule);
  const selectedUsage = selected?.passUsage ?? null;
  const selectedScheduleUsage =
    [
      selected?.passWindow ?? selectedRule,
      selectedUsage ? `${selectedUsage.used} de ${selectedUsage.max} usos` : null,
    ]
      .filter(Boolean)
      .join(' · ') || '—';
  const selectedVehicle = readText(selectedDetails?.vehiclePlate);
  // El consentimiento se guarda en el pase: la entrada sólo dice a cuál
  // pertenece. Sin él no se puede probar quién autorizó el tratamiento.
  const selectedConsent = selected?.consent ?? null;
  const selectedConsentLabel = selectedConsent?.acceptedAt
    ? selectedConsent.mode === 'at_gate'
      ? 'En portería'
      : 'Por enlace'
    : selectedConsent
      ? 'Sin registrar'
      : 'No aplica (sin pase)';
  const selectedConsentDetail = selectedConsent?.acceptedAt
    ? `${selectedConsentLabel} · ${new Date(selectedConsent.acceptedAt).toLocaleString('es-CO')}`
    : selectedConsentLabel;

  /**
   * Cierra una alerta de salida pendiente. No registra una salida: deja el
   * motivo y el autor, que es lo que el visitante nunca dejó en el portón.
   */
  async function resolveMissingExit() {
    if (!selected?.alertId) return;
    const note = alertNote.trim();
    if (note.length < 5) {
      setAlertError('Escribe al menos cinco caracteres explicando por qué se cierra.');
      return;
    }
    setResolvingAlert(true);
    setAlertError('');
    try {
      await post(`/api/alerts/${selected.alertId}/resolve`, { note });
      setAlertNote('');
      const refreshed = await get<BitacoraDetail>(`/api/bitacora/${selected.id}`);
      setSelected(refreshed.data);
      await load();
    } catch (err) {
      setAlertError(errorMessage(err));
    } finally {
      setResolvingAlert(false);
    }
  }

  async function openDetail(entry: BitacoraEntryRow) {
    setDetailTab('details');
    setDetailOpen(true);
    setDetailLoading(true);
    setSelected(null);
    setComment('');
    try {
      const result = await get<BitacoraDetail>(`/api/bitacora/${entry.id}`);
      setSelected(result.data);
    } catch (err) {
      setError(errorMessage(err));
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  }

  async function addComment() {
    if (!selected || !comment.trim()) return;
    setCommenting(true);
    setError(null);
    try {
      await post(`/api/bitacora/${selected.id}/comments`, { body: comment.trim() });
      const result = await get<BitacoraDetail>(`/api/bitacora/${selected.id}`);
      setSelected(result.data);
      setComment('');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCommenting(false);
    }
  }

  async function saveManual() {
    if (!manualSummary.trim()) return;
    setManualSaving(true);
    setError(null);
    try {
      let details: Record<string, unknown> | undefined;
      if (manualDetails.trim()) {
        details = JSON.parse(manualDetails) as Record<string, unknown>;
      }
      await post('/api/bitacora', {
        accessPointId: manualAccessPointId || undefined,
        summary: manualSummary.trim(),
        details,
      });
      setManualOpen(false);
      setManualSummary('');
      setManualDetails('');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setManualSaving(false);
    }
  }

  function resetFilters() {
    setType('all');
    setResult('all');
    setGuardId('all');
    setSearch('');
    setQueryText('');
    setFrom(defaultFrom ?? '');
    setTo(defaultTo ?? '');
    setAccessPointId(fixedAccessPointId ?? 'all');
    setPage(1);
  }

  function changeCommunity(value: string) {
    setCommunityFilter(value);
    setAccessPointId(fixedAccessPointId ?? 'all');
    setGuardId('all');
    setPage(1);
  }

  return (
    <div
      className={
        fill
          ? 'flex min-h-0 flex-1 flex-col gap-4'
          : compact
            ? 'space-y-4'
            : 'p-6 space-y-6 overflow-y-auto'
      }
    >
      {!compact && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-bold tracking-tight">Bitácora de accesos</h2>
            <p className="text-sm text-muted-foreground">
              Registro inmutable por lugar físico. Solo se agregan comentarios.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => {
              setManualAccessPointId(
                accessPointId !== 'all' ? accessPointId : (activeAccessPoints[0]?.id ?? ''),
              );
              setManualOpen(true);
            }}
            disabled={!canAddManual || activeAccessPoints.length === 0}
          >
            Agregar novedad
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1 space-y-1">
          <Label htmlFor="bitacora-search">Buscar</Label>
          <Input
            id="bitacora-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Persona, documento, destino..."
          />
        </div>
        {canPickCommunity && (
          <div className="space-y-1">
            <Label>Comunidad</Label>
            <Select value={communityFilter} onValueChange={changeCommunity}>
              <SelectTrigger className="w-56" aria-label="Filtrar por comunidad">
                <SelectValue placeholder="Selecciona una comunidad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_COMMUNITIES}>Todas las comunidades</SelectItem>
                {communities.map((community) => (
                  <SelectItem key={community.id} value={community.id}>
                    {community.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {!fixedAccessPointId && communityId && (
          <div className="space-y-1">
            <Label>Acceso</Label>
            <Select
              value={accessPointId}
              onValueChange={(value) => {
                setAccessPointId(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-56" aria-label="Filtrar por acceso">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los accesos</SelectItem>
                {accessPoints.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                    {!item.active ? ' (inactivo)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="space-y-1">
          <Label>Resultado</Label>
          <Select
            value={result}
            onValueChange={(value) => {
              setResult(value as BitacoraResultValue | 'all');
              setPage(1);
            }}
          >
            <SelectTrigger className="w-44" aria-label="Filtrar por resultado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {resultOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Guardia</Label>
          <Select
            value={guardId}
            onValueChange={(value) => {
              setGuardId(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-52" aria-label="Filtrar por guardia">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los guardias</SelectItem>
              {guards.map((guard) => (
                <SelectItem key={guard.id} value={guard.id}>
                  {guard.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {!types && (
          <div className="space-y-1">
            <Label>Tipo</Label>
            <Select
              value={type}
              onValueChange={(value) => {
                setType(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-48" aria-label="Filtrar por tipo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {(includeShifts ? Object.entries(typeLabels) : selectableTypeLabels).map(
                  ([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="space-y-1">
          <Label>Desde</Label>
          <Input
            type="date"
            aria-label="Filtrar desde"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="space-y-1">
          <Label>Hasta</Label>
          <Input
            type="date"
            aria-label="Filtrar hasta"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button type="button" variant="outline" onClick={resetFilters}>
          Limpiar
        </Button>
        <div className="flex items-center gap-1.5 pb-2 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={group}
              onChange={(event) => toggleGroup(event.target.checked)}
            />
            Agrupar usos
          </label>
          <HelpHint label="Agrupar usos">
            Junta la entrada y la salida del mismo pase y ordena la lista por fecha.
          </HelpHint>
        </div>
        {groupNotice ? (
          <span className="pb-2 text-xs text-muted-foreground">Ordenado por fecha</span>
        ) : null}
        {compact && (
          <Button
            type="button"
            onClick={() => {
              setManualAccessPointId(
                accessPointId !== 'all' ? accessPointId : (activeAccessPoints[0]?.id ?? ''),
              );
              setManualOpen(true);
            }}
            disabled={!canAddManual || activeAccessPoints.length === 0}
          >
            Agregar novedad
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-3xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : items.length === 0 ? (
        <div className="panel p-8 text-center text-sm text-muted-foreground">
          No hay movimientos para los filtros seleccionados.
        </div>
      ) : (
        <div
          className={
            fill
              ? 'min-h-0 flex-1 overflow-auto panel [&_[data-slot=table-container]]:overflow-visible'
              : 'max-h-[68vh] overflow-auto panel [&_[data-slot=table-container]]:overflow-visible'
          }
        >
          <Table className="w-full table-fixed text-xs [&_td]:px-2.5 [&_td]:py-2.5 [&_td]:align-middle [&_th]:px-2.5">
            <TableHeader className="[&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:whitespace-nowrap [&_th]:text-[13px] [&_th]:font-semibold">
              <TableRow>
                <SortableHead
                  label="Fecha"
                  field="date"
                  activeSort={sort}
                  dir={dir}
                  onSort={changeSort}
                  className="w-[7%]"
                />
                <TableHead className="w-[5.5%]">Hora</TableHead>
                {!shiftOnly && (
                  <SortableHead
                    label="Persona"
                    field="person"
                    activeSort={sort}
                    dir={dir}
                    onSort={changeSort}
                    className="w-[12%]"
                    style={{ paddingLeft: '1.75rem' }}
                  />
                )}
                {!shiftOnly && <TableHead className="w-[5.5%]">Vehículo</TableHead>}
                <SortableHead
                  label="Guardia"
                  field="guard"
                  activeSort={sort}
                  dir={dir}
                  onSort={changeSort}
                  className="w-[8%]"
                />
                {!shiftOnly && (
                  <SortableHead
                    label="Autorizó"
                    field="authorizer"
                    activeSort={sort}
                    dir={dir}
                    onSort={changeSort}
                    className="w-[13%]"
                  />
                )}
                {!shiftOnly && (
                  <SortableHead
                    label="Destino"
                    field="destination"
                    activeSort={sort}
                    dir={dir}
                    onSort={changeSort}
                    className="w-[11%]"
                  />
                )}
                <SortableHead
                  label="Acceso"
                  field="accessPoint"
                  activeSort={sort}
                  dir={dir}
                  onSort={changeSort}
                  className="w-[9%]"
                />
                {showCommunity && (
                  <SortableHead
                    label="Comunidad"
                    field="community"
                    activeSort={sort}
                    dir={dir}
                    onSort={changeSort}
                    className="w-[7%]"
                  />
                )}
                <TableHead className="w-[13%]">Observación</TableHead>
                <TableHead className="w-[9%]">Notas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayItems.map((entry, index) => {
                const startsPair = group && startsUsePair(displayItems, index, dir);
                const endsPair = group && index > 0 && startsUsePair(displayItems, index - 1, dir);
                const inPair = startsPair || endsPair;
                return (
                  <TableRow
                    key={entry.id}
                    className={[
                      'cursor-pointer',
                      inPair
                        ? '[&>td]:border-foreground/40 [&>td:first-child]:border-l-2 [&>td:last-child]:border-r-2'
                        : '',
                      startsPair ? '[&>td]:border-t-2' : '',
                      endsPair ? '[&>td]:border-b-2' : '',
                    ].join(' ')}
                    onClick={() => openDetail(entry)}
                  >
                    <TableCell className="whitespace-nowrap">
                      {formatDay(entry.createdAt)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatTime(entry.createdAt)}
                    </TableCell>
                    {!shiftOnly && (
                      <TableCell
                        className="truncate"
                        style={{ paddingLeft: '1.75rem' }}
                        title={entryVisitorName(entry) ?? '—'}
                      >
                        {entryVisitorName(entry) ?? '—'}
                      </TableCell>
                    )}
                    {!shiftOnly && (
                      <TableCell className="truncate">{entryVehicle(entry) ?? '—'}</TableCell>
                    )}
                    <TableCell className="truncate" title={entry.guardName ?? '—'}>
                      {entry.guardName ?? '—'}
                    </TableCell>
                    {!shiftOnly && (
                      <TableCell>
                        <p className="truncate" title={entry.authorizedByName ?? '—'}>
                          {entry.authorizedByName ?? '—'}
                        </p>
                        {entry.authorizedByUnitPath ? (
                          <p
                            className="truncate text-[11px] text-muted-foreground"
                            title={entry.authorizedByUnitPath}
                          >
                            {entry.authorizedByUnitPath}
                          </p>
                        ) : null}
                      </TableCell>
                    )}
                    {!shiftOnly && (
                      <TableCell className="truncate" title={entry.destinationPath ?? '—'}>
                        {entry.destinationPath ?? '—'}
                      </TableCell>
                    )}
                    <TableCell className="truncate" title={entry.accessPointName}>
                      {entry.accessPointName}
                    </TableCell>
                    {showCommunity && (
                      <TableCell className="truncate" title={entry.communityName ?? '—'}>
                        {entry.communityName ?? '—'}
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1">
                        {actionBadge(entry.type) ? (
                          <Badge variant={actionBadge(entry.type)!.variant}>
                            {actionBadge(entry.type)!.label}
                          </Badge>
                        ) : null}
                        {entry.missingExitAlert ? (
                          <Badge variant="destructive">Sin salida</Badge>
                        ) : null}
                      </div>
                      <p
                        className="mt-1 truncate text-[11px] text-muted-foreground"
                        title={entry.summary}
                      >
                        {entry.summary}
                      </p>
                    </TableCell>
                    <TableCell>
                      <NoteCounters entry={entry} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>
          Página {page} de {totalPages} · {total} movimientos
        </span>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline">Filas por página</span>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              setPageSize(Number(value));
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-20" aria-label="Filas por página">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="35">35</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Página anterior"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            ←
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Página siguiente"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            →
          </Button>
        </div>
      </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col gap-3 overflow-hidden sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Detalle del movimiento</DialogTitle>
            <DialogDescription>
              La entrada original no se puede editar. Las novedades y los comentarios viven en su
              propia pestaña.
            </DialogDescription>
          </DialogHeader>
          {detailLoading || !selected ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-4">
              <section className="flex flex-wrap items-start justify-between gap-2 rounded-3xl border border-border bg-muted/30 px-3 py-2">
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-base font-semibold">
                    {selectedVisitorName ?? 'Visitante sin registrar'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(selected.createdAt)} · {selected.accessPointName}
                    {selected.communityName ? ` · ${selected.communityName}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {actionBadge(selected.type) ? (
                    <Badge variant={actionBadge(selected.type)!.variant}>
                      {actionBadge(selected.type)!.label}
                    </Badge>
                  ) : null}
                  <ResultBadge result={selected.result} />
                  {selected.missingExitAlert ? (
                    <Badge variant="destructive">Sin salida</Badge>
                  ) : null}
                </div>
              </section>

              <Tabs value={detailTab} onValueChange={setDetailTab} className="min-h-0 flex-1">
                <TabsList className="w-full justify-start overflow-x-auto">
                  <TabsTrigger value="details">Detalle</TabsTrigger>
                  <TabsTrigger value="notes">
                    Novedades y comentarios ({selected.newsCount + selected.commentCount})
                  </TabsTrigger>
                </TabsList>

                <TabsContent
                  value="details"
                  className="mt-2 min-h-0 space-y-2 overflow-y-auto pr-1"
                >
                  {selected.alertId ? (
                    <section className="space-y-1.5 rounded-3xl border border-warning/40 bg-warning/10 px-3 py-2">
                      <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Salida pendiente
                      </h3>
                      <p className="text-sm">
                        La alerta sigue abierta porque el visitante nunca registró su salida.
                        Cerrarla no registra una salida: deja constancia de quién la cerró y por
                        qué.
                      </p>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Input
                          aria-label="Motivo de cierre"
                          value={alertNote}
                          onChange={(event) => setAlertNote(event.target.value)}
                          placeholder="Ej.: el guardia confirmó la salida por radio"
                        />
                        <Button
                          type="button"
                          onClick={resolveMissingExit}
                          disabled={resolvingAlert || alertNote.trim().length < 5}
                        >
                          {resolvingAlert ? 'Cerrando…' : 'Marcar salida resuelta'}
                        </Button>
                      </div>
                      {alertError && (
                        <p role="alert" className="text-sm text-destructive">
                          {alertError}
                        </p>
                      )}
                    </section>
                  ) : null}

                  <section className="space-y-1.5 rounded-3xl border border-border p-3">
                    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Acceso
                    </h3>
                    <DetailGrid className="gap-x-4 gap-y-2">
                      <InlineField label="Fecha" value={formatDate(selected.createdAt)} />
                      <InlineField label="Comunidad" value={selected.communityName ?? '—'} />
                      <InlineField label="Acceso" value={selected.accessPointName} />
                      <InlineField
                        label="Destino"
                        value={selectedDetailDestination ?? selected.destinationPath ?? '—'}
                      />
                      <InlineField
                        label="Tipo de turno"
                        value={
                          selected.passType
                            ? (PASS_TYPE_LABEL[selected.passType] ?? selected.passType)
                            : '—'
                        }
                      />
                      <InlineField label="Horario y usos" value={selectedScheduleUsage} />
                      <InlineField
                        label="Acción"
                        value={MOVE_ACTION_LABEL[selected.type] ?? selected.type}
                      />
                      {selected.type === 'pass_exit' ? (
                        <InlineField
                          label="Duración"
                          value={
                            selected.passDurationSeconds != null
                              ? formatDuration(selected.passDurationSeconds)
                              : '—'
                          }
                        />
                      ) : null}
                    </DetailGrid>
                  </section>

                  <section className="space-y-1.5 rounded-3xl border border-border p-3">
                    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Autorizador
                    </h3>
                    <DetailGrid className="gap-x-4 gap-y-2">
                      <InlineField label="Nombre" value={selected.authorizedByName ?? '—'} />
                      <InlineField label="Unidad" value={selected.authorizedByUnitPath ?? '—'} />
                      <InlineField label="Teléfono" value={selected.authorizedByPhone ?? '—'} />
                      <InlineField label="Correo" value={selected.authorizedByEmail ?? '—'} />
                    </DetailGrid>
                  </section>

                  <section className="space-y-1.5 rounded-3xl border border-border p-3">
                    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Visitante
                    </h3>
                    <DetailGrid className="gap-x-4 gap-y-2">
                      <InlineField label="Nombre" value={selectedVisitorName ?? '—'} />
                      <InlineField label="Documento" value={selectedVisitorDocument ?? '—'} />
                      <InlineField label="Vehículo" value={selectedVehicle ?? '—'} />
                      <InlineField label="Consentimiento" value={selectedConsentDetail} />
                    </DetailGrid>
                  </section>

                  <section className="space-y-1.5 rounded-3xl border border-border p-3">
                    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Evidencia
                    </h3>
                    <ScanEvidence scanId={selected.passScanId} showTitle={false} />
                  </section>

                  <section className="space-y-1.5 rounded-3xl border border-border p-3">
                    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Punto de control
                    </h3>
                    <DetailGrid className="gap-x-4 gap-y-2">
                      <InlineField label="Guardia" value={selected.guardName ?? '—'} />
                      <InlineField label="Acción" value={controlActionLabel(selected)} />
                      <InlineField label="Motivo" value={selectedReasonLabel ?? '—'} span="full" />
                    </DetailGrid>
                  </section>

                  <details className="rounded-3xl border border-border">
                    <summary className="cursor-pointer px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Detalles técnicos
                    </summary>
                    <pre className="max-h-56 overflow-auto border-t border-border bg-muted/30 p-4 text-xs">
                      {technicalJson(selected.details)}
                    </pre>
                  </details>
                </TabsContent>

                <TabsContent value="notes" className="mt-2 min-h-0 space-y-2 overflow-y-auto pr-1">
                  <section className="space-y-1 rounded-3xl border border-border bg-muted/30 px-4 py-3">
                    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Novedad del guardia
                    </h3>
                    {selectedGuardNote ? (
                      <p className="whitespace-pre-wrap text-sm">{selectedGuardNote}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Sin novedad registrada para este movimiento.
                      </p>
                    )}
                  </section>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      COMENTARIOS ({selected.comments.length})
                    </p>
                    {selected.comments.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Sin comentarios.</p>
                    ) : (
                      selected.comments.map((item) => (
                        <div key={item.id} className="rounded-3xl border border-border px-4 py-3">
                          <p className="text-sm">{item.body}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.authorName ?? 'Sistema'} · {formatDate(item.createdAt)}
                          </p>
                        </div>
                      ))
                    )}
                    <div className="flex gap-2">
                      <Input
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                        placeholder="Agregar comentario"
                      />
                      <Button
                        type="button"
                        onClick={addComment}
                        disabled={commenting || !comment.trim()}
                      >
                        {commenting ? 'Enviando…' : 'Comentar'}
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agregar novedad</DialogTitle>
            <DialogDescription>
              La novedad queda asociada al acceso y no se puede editar después.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Acceso</Label>
              <Select value={manualAccessPointId} onValueChange={setManualAccessPointId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona un acceso" />
                </SelectTrigger>
                <SelectContent>
                  {activeAccessPoints.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="manual-summary">Resumen</Label>
              <Input
                id="manual-summary"
                value={manualSummary}
                onChange={(event) => setManualSummary(event.target.value)}
                placeholder="Paquete para A-101"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="manual-details">Detalle JSON (opcional)</Label>
              <textarea
                id="manual-details"
                className="min-h-24 w-full rounded-3xl border border-transparent bg-input/50 px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring"
                value={manualDetails}
                onChange={(event) => setManualDetails(event.target.value)}
                placeholder='{"paquete":"A-101","empresa":"Moto"}'
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setManualOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={saveManual}
              disabled={manualSaving || !manualSummary.trim() || !manualAccessPointId}
            >
              {manualSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
