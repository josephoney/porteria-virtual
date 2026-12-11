import { useCallback, useEffect, useState } from 'react';
import type { GuardShiftHistoryItem } from '@porteria/shared';

import { useAuth } from '../../contexts/AuthContext';
import { downloadFile, get } from '../../lib/apiClient';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

interface AccessPointRow {
  id: string;
  name: string;
}

function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function formatDateTime(value: string | Date | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
}

export function GuardShiftHistoryView() {
  const { activeMembership } = useAuth();
  const communityId = activeMembership?.communityId ?? null;
  const [accessPoints, setAccessPoints] = useState<AccessPointRow[]>([]);
  const [accessPointId, setAccessPointId] = useState('all');
  const [status, setStatus] = useState('all');
  const [from, setFrom] = useState(() => {
    const value = new Date();
    value.setDate(value.getDate() - 7);
    return isoDate(value);
  });
  const [to, setTo] = useState(() => isoDate(new Date()));
  const [items, setItems] = useState<GuardShiftHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!communityId) return;
    let cancelled = false;
    get<{ items: AccessPointRow[] }>(
      `/api/communities/${communityId}/access-points?includeInactive=true`,
    )
      .then((result) => !cancelled && setAccessPoints(result.data.items))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [communityId]);

  const query = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (communityId) params.set('communityId', communityId);
    if (accessPointId !== 'all') params.set('accessPointId', accessPointId);
    if (status !== 'all') params.set('status', status);
    if (from) params.set('from', new Date(`${from}T00:00:00`).toISOString());
    if (to) params.set('to', new Date(`${to}T23:59:59`).toISOString());
    return params;
  }, [communityId, accessPointId, status, from, to, page, pageSize]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await get<{ items: GuardShiftHistoryItem[]; total: number }>(
        `/api/guard/shifts?${query().toString()}`,
      );
      setItems(result.data.items);
      setTotal(result.data.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el histórico.');
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void load();
  }, [load]);

  async function exportAs(format: 'csv' | 'pdf') {
    setExporting(format);
    try {
      const params = query();
      params.delete('page');
      params.delete('pageSize');
      params.set('format', format);
      const file = await downloadFile(`/api/guard/shifts/export?${params.toString()}`);
      saveBlob(file.blob, file.filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo exportar.');
    } finally {
      setExporting(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label>Acceso</Label>
          <Select
            value={accessPointId}
            onValueChange={(value) => {
              setAccessPointId(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {accessPoints.map((accessPoint) => (
                <SelectItem key={accessPoint.id} value={accessPoint.id}>
                  {accessPoint.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Desde</Label>
          <Input
            type="date"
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
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="space-y-1">
          <Label>Estado</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="open">En curso</SelectItem>
              <SelectItem value="closed">Cerrados</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          variant="outline"
          onClick={() => void exportAs('csv')}
          disabled={exporting !== null}
        >
          {exporting === 'csv' ? 'Exportando…' : 'CSV'}
        </Button>
        <Button
          variant="outline"
          onClick={() => void exportAs('pdf')}
          disabled={exporting !== null}
        >
          {exporting === 'pdf' ? 'Exportando…' : 'PDF'}
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="panel overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Guardia</TableHead>
              <TableHead>Acceso</TableHead>
              <TableHead>Entrada</TableHead>
              <TableHead>Salida</TableHead>
              <TableHead>Duración</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead>Cerrado por</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.guardName ?? '—'}</TableCell>
                <TableCell>{item.accessPointName ?? '—'}</TableCell>
                <TableCell>{formatDateTime(item.startedAt)}</TableCell>
                <TableCell>{item.endedAt ? formatDateTime(item.endedAt) : 'En curso'}</TableCell>
                <TableCell>{Math.round(item.durationSeconds / 60)} min</TableCell>
                <TableCell>
                  <Badge variant={item.status === 'open' ? 'success' : 'secondary'}>
                    {item.status === 'open' ? 'En curso' : 'Cerrado'}
                  </Badge>
                </TableCell>
                <TableCell>{item.closedReason ?? '—'}</TableCell>
                <TableCell>{item.closedByName ?? '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {loading && <p className="p-4 text-sm text-muted-foreground">Cargando…</p>}
        {!loading && items.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">Sin turnos en el rango.</p>
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Página {page} de {totalPages} · {total} turnos
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            ←
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            disabled={page >= totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            →
          </Button>
        </div>
      </div>
    </div>
  );
}
