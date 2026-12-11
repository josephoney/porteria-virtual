import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { get, post, patch, del, ApiError } from '../../lib/apiClient';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/table';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { LabelWithHelp, HelpHint } from '../ui/help-hint';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '../ui/alert';
import { LoadingState } from '../ui/loading-state';
import {
  RiSearchLine,
  RiUserAddLine,
  RiLockPasswordLine,
  RiUserFollowLine,
  RiUserUnfollowLine,
  RiUserMinusLine,
  RiMailSendLine,
  RiMapPinLine,
  RiDeleteBinLine,
} from '@remixicon/react';
import { emailError, fieldA11y, hasErrors, minLengthError, requiredError } from '../../lib/form';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { WorkstationDialog, type WorkstationTarget } from './WorkstationDialog';

interface MembershipView {
  id: string;
  role: string;
  status: string;
  organizationId: string;
  communityId: string | null;
  communityName?: string | null;
  unitId: string | null;
  locationUnitId: string | null;
  locationUnitName?: string | null;
  locationUnitCode?: string | null;
  defaultAccessPointId?: string | null;
  defaultAccessPointName?: string | null;
}

interface UserData {
  id: string;
  email: string;
  name: string;
  personName?: string | null;
  personDocumentNumber?: string | null;
  personPhone?: string | null;
  isPlatformAdmin: boolean;
  active: boolean;
  mustChangePassword?: boolean;
  /** Todavía no eligió contraseña: el alta fue hecha por un administrador. */
  pendingActivation?: boolean;
  memberships: MembershipView[];
}

interface CommunityOption {
  id: string;
  name: string;
}

interface UnitOption {
  id: string;
  code: string;
}

const ROLES = [
  'org_admin',
  'community_admin',
  'operator',
  'guard',
  'owner',
  'tenant',
  'resident',
  'staff',
];

const ROLE_LABELS: Record<string, string> = {
  org_admin: 'Admin organización',
  community_admin: 'Admin comunidad',
  operator: 'Operador',
  guard: 'Guardia',
  owner: 'Propietario',
  tenant: 'Inquilino',
  resident: 'Residente',
  staff: 'Staff',
};

/**
 * El servidor exige unidad sólo a los roles que viven en una unidad
 * (`validateMembershipScope`), y comunidad a todos menos admin de organización
 * y staff. El formulario aplica la misma regla: si no, el alta termina en un
 * 400 que quien llena el formulario no puede arreglar desde ahí.
 */
const UNIT_ROLES = ['owner', 'tenant', 'resident'];
const COMMUNITY_REQUIRED_ROLES = [
  'community_admin',
  'operator',
  'guard',
  'owner',
  'tenant',
  'resident',
];

const DELETE_ERRORS: Record<string, string> = {
  last_org_admin: 'No puedes quitar la última asignación de administrador de la organización.',
  own_active_membership: 'No puedes quitar tu propia asignación activa.',
  open_shift: 'La persona tiene un turno abierto. Fuerza el cierre del turno y vuelve a intentar.',
  'Role out of scope': 'No puedes quitar una asignación con un rol que no puedes asignar.',
  tenant_read_only: 'El administrador de plataforma no puede modificar datos del conjunto.',
};

/**
 * Códigos que devuelve `deleteUser` en el servidor al eliminar una cuenta.
 * El resto de mensajes se muestran tal cual llegan.
 */
const DELETE_USER_ERRORS: Record<string, string> = {
  not_found: 'No encontramos esa cuenta o el correo no coincide con el de la fila.',
  self: 'No puedes eliminar tu propia cuenta.',
  forbidden: 'Tu rol no permite eliminar cuentas en esta organización.',
  other_org:
    'Esa cuenta también tiene asignaciones en otra organización o comunidad: no se puede eliminar desde aquí.',
  last_org_admin:
    'Es la última persona con rol de administrador de la organización: no se puede eliminar.',
};

/** Código de error que manda la API en el cuerpo, si lo trae. */
function apiErrorCode(err: unknown): string | undefined {
  if (!(err instanceof ApiError)) return undefined;
  const body = err.body as { code?: unknown } | null;
  return typeof body?.code === 'string' ? body.code : undefined;
}

export function UsersTable() {
  const { user, activeMembership } = useAuth();
  const assignableRoles = useMemo(() => {
    if (!user) return [];
    if (user.isPlatformAdmin) return ROLES;
    if (activeMembership?.role === 'org_admin') return ROLES.filter((r) => r !== 'org_admin');
    if (activeMembership?.role === 'community_admin') {
      return ROLES.filter((r) => !['org_admin', 'community_admin'].includes(r));
    }
    return [];
  }, [user, activeMembership]);
  const [users, setUsers] = useState<UserData[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [scopeTotal, setScopeTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [actionError, setActionError] = useState('');
  const [resetTarget, setResetTarget] = useState<UserData | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetRepeat, setResetRepeat] = useState('');
  const [resetMode, setResetMode] = useState<'direct' | 'link'>('direct');
  const [resetMustChange, setResetMustChange] = useState(true);
  const [resetResult, setResetResult] = useState<string | null>(null);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetFieldErrors, setResetFieldErrors] = useState<{
    password?: string;
    repeat?: string;
  }>({});
  /** Enlace de activación que no salió por correo: se muestra una sola vez. */
  const [createdActivation, setCreatedActivation] = useState<{
    email: string;
    url: string;
  } | null>(null);
  const [activationTarget, setActivationTarget] = useState<UserData | null>(null);
  const [activationBusy, setActivationBusy] = useState(false);
  const [activationResult, setActivationResult] = useState<{
    email: string;
    sent: boolean;
    url?: string;
  } | null>(null);

  /**
   * Mismo alcance que aplica el servidor, para no ofrecer una acción que va a
   * ser rechazada: nadie resetea a un par, a un platform admin ni a otra
   * comunidad.
   */
  function canResetUser(target: UserData): boolean {
    if (target.isPlatformAdmin) return false;
    if (target.id === user?.id) return false;
    if (target.memberships.length === 0) return false;
    if (activeMembership?.role === 'org_admin') {
      return target.memberships.every((membership) => membership.role !== 'org_admin');
    }
    if (activeMembership?.role === 'community_admin') {
      return target.memberships.every(
        (membership) =>
          membership.communityId === activeMembership.communityId &&
          ['operator', 'guard', 'resident'].includes(membership.role),
      );
    }
    return false;
  }

  /**
   * Mismo alcance que el alta: un `community_admin` no reenvía a otra comunidad
   * ni a un administrador, y un `org_admin` no toca a otro `org_admin`.
   */
  function canResendActivation(target: UserData): boolean {
    if (!target.pendingActivation) return false;
    if (target.isPlatformAdmin) return Boolean(user?.isPlatformAdmin);
    if (target.memberships.length === 0) return false;
    if (user?.isPlatformAdmin) return true;
    if (activeMembership?.role === 'org_admin') {
      return target.memberships.every(
        (membership) =>
          membership.role !== 'org_admin' &&
          membership.organizationId === activeMembership.organizationId,
      );
    }
    if (activeMembership?.role === 'community_admin') {
      return target.memberships.every(
        (membership) =>
          membership.communityId === activeMembership.communityId &&
          !['org_admin', 'community_admin'].includes(membership.role),
      );
    }
    return false;
  }

  /**
   * El borrado es definitivo, así que se ofrece solo con el alcance que valida
   * el servidor: nadie se elimina a sí mismo, a un platform admin, ni a alguien
   * que también pertenece a otra comunidad u organización.
   */
  function canDeleteUser(target: UserData): boolean {
    if (target.isPlatformAdmin) return false;
    if (target.id === user?.id) return false;
    if (user?.isPlatformAdmin) return true;
    if (activeMembership?.role === 'org_admin') {
      return target.memberships.every(
        (membership) =>
          membership.role !== 'org_admin' &&
          membership.organizationId === activeMembership.organizationId,
      );
    }
    if (activeMembership?.role === 'community_admin') {
      return target.memberships.every(
        (membership) =>
          membership.communityId === activeMembership.communityId &&
          !['org_admin', 'community_admin'].includes(membership.role),
      );
    }
    return false;
  }

  async function handleResendActivation(target: UserData) {
    setActivationBusy(true);
    setActionError('');
    try {
      const { data } = await post<{ emailSent: boolean; activationUrl?: string }>(
        `/api/users/${target.id}/activation`,
      );
      setActivationTarget(null);
      setActivationResult({
        email: target.email,
        sent: data.emailSent,
        ...(data.activationUrl ? { url: data.activationUrl } : {}),
      });
    } catch (err: unknown) {
      setActionError(err instanceof ApiError ? err.message : 'No se pudo reenviar la activación.');
      setActivationTarget(null);
    } finally {
      setActivationBusy(false);
    }
  }

  /** Define una contraseña temporal y decide si obliga a cambiarla al entrar. */
  function openResetDialog(target: UserData) {
    setResetTarget(target);
    setResetPassword(`Zima-${Math.random().toString(36).slice(2, 8)}`);
    setResetRepeat('');
    setResetMode('direct');
    setResetMustChange(true);
    setResetResult(null);
    setActionError('');
    setResetFieldErrors({});
  }

  async function submitReset(event: React.FormEvent) {
    event.preventDefault();
    if (!resetTarget) return;

    const validation = {
      password:
        resetMode === 'direct'
          ? requiredError(resetPassword, 'La contraseña') ||
            minLengthError(resetPassword, 8, 'La contraseña')
          : '',
      repeat:
        resetMode === 'direct' && resetPassword !== resetRepeat
          ? 'Las contraseñas no coinciden.'
          : '',
    };
    setResetFieldErrors(validation);
    if (hasErrors(validation)) return;

    setResetBusy(true);
    try {
      await post(`/api/accounts/${resetTarget.id}/password`, {
        mode: resetMode,
        ...(resetMode === 'direct'
          ? { password: resetPassword, mustChange: resetMustChange }
          : { mustChange: true }),
      });
      // El modo enlace no devuelve contraseña: se avisa que salió el correo.
      setResetResult(resetMode === 'direct' ? resetPassword : 'link-sent');
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo cambiar la contraseña de esa cuenta.',
      );
    } finally {
      setResetBusy(false);
    }
  }
  const [communities, setCommunities] = useState<CommunityOption[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    documentNumber: '',
    phone: '',
    role: 'operator',
    unitId: '',
  });
  const [communityIds, setCommunityIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [creating, setCreating] = useState(false);
  const [createFieldErrors, setCreateFieldErrors] = useState<{
    email?: string;
    community?: string;
    unit?: string;
  }>({});
  const [assignmentUser, setAssignmentUser] = useState<UserData | null>(null);
  const [workstationTarget, setWorkstationTarget] = useState<{
    email: string;
    target: WorkstationTarget;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    user: UserData;
    membership: MembershipView;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  /**
   * Confirmación de «Eliminar usuario».
   *
   * Acá sí desaparece la cuenta, así que se pide escribir el correo: es la
   * única acción de la tabla que no se puede deshacer.
   */
  const [deleteUserTarget, setDeleteUserTarget] = useState<UserData | null>(null);
  const [deleteUserEmail, setDeleteUserEmail] = useState('');
  const [deletingUser, setDeletingUser] = useState(false);
  /** Qué se acaba de quitar, para dejar el cambio a la vista. */
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [assignmentUnits, setAssignmentUnits] = useState<UnitOption[]>([]);
  const [assignmentSaving, setAssignmentSaving] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({
    communityId: '',
    role: 'operator',
    locationUnitId: '',
  });

  // Sólo la primera carga muestra el loader: al paginar o filtrar, la tabla
  // se queda con los datos anteriores en lugar de borrarse.
  const initialLoading = loading && !hasLoaded;

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setFetchError('');

    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '10' });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const { data } = await get<{
        data: UserData[];
        total: number;
        scopeTotal?: number;
      }>(`/api/users?${params.toString()}`);
      setUsers(data.data);
      setTotal(data.total);
      setScopeTotal(data.scopeTotal ?? data.total);
    } catch {
      setUsers([]);
      setTotal(0);
      setFetchError('No se pudieron cargar los usuarios. Reintenta en unos segundos.');
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [page, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    get<CommunityOption[]>('/api/communities')
      .then(({ data }) => setCommunities(data))
      .catch(() => setCommunities([]));
  }, []);

  // Un residente va a una sola comunidad: con dos no hay unidad posible.
  const unitCommunityId = communityIds.length === 1 ? communityIds[0] : '';
  const wantsUnit = UNIT_ROLES.includes(form.role);
  const needsCommunity = COMMUNITY_REQUIRED_ROLES.includes(form.role);

  useEffect(() => {
    // Sólo los roles de unidad la necesitan: para el resto no se pide la lista.
    if (!unitCommunityId || !wantsUnit) {
      setUnits([]);
      return;
    }
    get<UnitOption[]>(`/api/communities/${unitCommunityId}/units`)
      .then(({ data }) => setUnits(data))
      .catch(() => setUnits([]));
  }, [unitCommunityId, wantsUnit]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();

    const validation = {
      email: emailError(form.email),
      community:
        needsCommunity && communityIds.length === 0
          ? 'Elige al menos una comunidad para este rol.'
          : '',
      unit:
        wantsUnit && communityIds.length > 1
          ? 'Un residente pertenece a una sola comunidad: elige una para asignarle unidad.'
          : wantsUnit && communityIds.length === 1 && !form.unitId
            ? 'Elige la unidad donde vive.'
            : '',
    };
    setCreateFieldErrors(validation);
    if (hasErrors(validation)) return;

    setError('');
    setCreating(true);
    try {
      const { data: created } = await post<{
        emailSent: boolean;
        activationUrl?: string;
      }>('/api/users', {
        email: form.email.trim(),
        // El correo alcanza: el servidor deriva el nombre cuando falta y el
        // guardia lo completa al entrar por primera vez.
        firstName: form.firstName.trim() || undefined,
        lastName: form.lastName.trim() || undefined,
        documentNumber: form.documentNumber || undefined,
        phone: form.phone || undefined,
        role: form.role,
        communityId: communityIds[0] ?? null,
        communityIds,
        locationUnitId: wantsUnit && communityIds.length === 1 ? form.unitId || null : null,
      });
      setCommunityIds([]);
      setForm({
        email: '',
        firstName: '',
        lastName: '',
        documentNumber: '',
        phone: '',
        role: 'operator',
        unitId: '',
      });
      if (!created.emailSent && created.activationUrl) {
        // El correo no salió: el enlace se muestra una sola vez, acá mismo.
        setCreatedActivation({ email: form.email, url: created.activationUrl });
      } else {
        setFormOpen(false);
      }
      fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Error al crear usuario');
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(user: UserData) {
    const nextActive = !user.active;
    setActionError('');
    setUsers((prev) =>
      prev.map((item) => (item.id === user.id ? { ...item, active: nextActive } : item)),
    );
    try {
      await patch(`/api/users/${user.id}`, { active: nextActive });
      if (statusFilter !== 'all') fetchUsers();
    } catch (err: unknown) {
      setUsers((prev) =>
        prev.map((item) => (item.id === user.id ? { ...item, active: user.active } : item)),
      );
      setActionError(
        err instanceof ApiError ? err.message : 'No se pudo actualizar el estado del usuario',
      );
    }
  }

  async function handleRoleChange(membershipId: string, newRole: string) {
    try {
      await patch(`/api/memberships/${membershipId}`, { role: newRole });
      fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Error al cambiar el rol');
    }
  }

  async function handleMembershipStatus(membership: MembershipView, status: 'active' | 'inactive') {
    try {
      await patch(`/api/memberships/${membership.id}`, { status });
      fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Error al actualizar la asignación');
    }
  }

  async function handleDeleteMembership() {
    if (!deleteTarget) return;
    const { user: targetUser, membership } = deleteTarget;
    setDeleting(true);
    setActionError('');
    setActionNotice(null);
    try {
      await del(`/api/memberships/${membership.id}`);
      setActionNotice(
        activeMembership?.role === 'community_admin'
          ? `Quitaste la asignación de ${targetUser.email}. La cuenta sigue existiendo; la verá un administrador de la organización.`
          : `Quitaste la asignación de ${targetUser.email} en ${
              membership.communityName ?? 'la organización'
            }. La persona sigue en la lista sin rol: asígnale uno cuando quieras.`,
      );
      fetchUsers();
    } catch (err: unknown) {
      const message = err instanceof ApiError ? err.message : '';
      setActionError(
        DELETE_ERRORS[message] ?? 'No se pudo quitar la asignación. Reintenta en unos segundos.',
      );
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  /** Elimina la cuenta y todas sus asignaciones: no se puede deshacer. */
  async function handleDeleteUser(event: React.FormEvent) {
    event.preventDefault();
    if (!deleteUserTarget) return;
    const email = deleteUserTarget.email;
    setDeletingUser(true);
    setActionError('');
    setActionNotice(null);
    try {
      await del(`/api/users/${deleteUserTarget.id}`, { confirmEmail: deleteUserEmail.trim() });
      setActionNotice(`Eliminaste la cuenta de ${email}. Su historial de accesos se conserva.`);
      setDeleteUserTarget(null);
      setDeleteUserEmail('');
      fetchUsers();
    } catch (err: unknown) {
      const code = apiErrorCode(err);
      setActionError(
        (code ? DELETE_USER_ERRORS[code] : undefined) ??
          (err instanceof ApiError ? err.message : 'No se pudo eliminar la cuenta.'),
      );
    } finally {
      setDeletingUser(false);
    }
  }

  function openAssignment(user: UserData) {
    setError('');
    setAssignmentUser(user);
    setAssignmentForm({
      communityId: '',
      role: assignableRoles[0] ?? 'operator',
      locationUnitId: '',
    });
    setAssignmentUnits([]);
  }

  useEffect(() => {
    if (!assignmentForm.communityId) {
      setAssignmentUnits([]);
      return;
    }
    get<UnitOption[]>(`/api/communities/${assignmentForm.communityId}/units`)
      .then(({ data }) => setAssignmentUnits(data))
      .catch(() => setAssignmentUnits([]));
  }, [assignmentForm.communityId]);

  async function handleAddAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!assignmentUser || !assignmentForm.communityId) return;
    setError('');
    setAssignmentSaving(true);
    try {
      await post('/api/memberships', {
        userId: assignmentUser.id,
        role: assignmentForm.role,
        communityId: assignmentForm.communityId,
        locationUnitId: assignmentForm.locationUnitId || null,
      });
      setAssignmentUser(null);
      fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Error al agregar la asignación');
    } finally {
      setAssignmentSaving(false);
    }
  }

  const totalPages = Math.ceil(total / 10);
  const hasFilters = Boolean(debouncedSearch) || statusFilter !== 'all';
  const currentCommunity = activeMembership?.communityId
    ? communities.find((community) => community.id === activeMembership.communityId)
    : null;
  const scopeLabel = user?.isPlatformAdmin
    ? 'en la plataforma'
    : activeMembership?.role === 'community_admin'
      ? `en ${currentCommunity?.name ?? 'la comunidad'}`
      : 'en la organización';
  const userWord = scopeTotal === 1 ? 'usuario' : 'usuarios';
  const countText = hasFilters
    ? `${total} resultado${total === 1 ? '' : 's'} de ${scopeTotal} ${userWord}`
    : `${scopeTotal} ${userWord} ${scopeLabel}`;
  const scopeDescription = hasFilters
    ? `Filtrado de ${scopeTotal} ${userWord} ${scopeLabel}`
    : activeMembership?.role === 'community_admin'
      ? 'Usuarios con membresía en esta comunidad'
      : 'Usuarios registrados en el nivel actual';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold">{countText}</p>
            <p className="text-xs text-muted-foreground">{scopeDescription}</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog
              open={formOpen}
              onOpenChange={(open) => {
                setFormOpen(open);
                if (!open) {
                  setCreateFieldErrors({});
                  setCreatedActivation(null);
                }
              }}
            >
              <DialogTrigger asChild>
                <Button size="sm">+ Nuevo Usuario</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{createdActivation ? 'Cuenta creada' : 'Nuevo Usuario'}</DialogTitle>
                </DialogHeader>
                {createdActivation ? (
                  <div className="space-y-3">
                    <p className="text-sm">
                      La cuenta de <span className="font-medium">{createdActivation.email}</span>{' '}
                      quedó creada, pero el correo de activación no pudo enviarse. Comparte este
                      enlace una sola vez:
                    </p>
                    <code className="block break-all rounded-xl bg-muted px-3 py-2 font-mono text-sm">
                      {createdActivation.url}
                    </code>
                    <p className="text-xs text-muted-foreground">
                      Vence en 60 minutos y no se puede volver a mostrar.
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => navigator.clipboard.writeText(createdActivation.url)}
                      >
                        Copiar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setFormOpen(false);
                          setCreatedActivation(null);
                        }}
                      >
                        Listo
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleCreate} className="flex flex-col gap-3" noValidate>
                    <div className="space-y-2 rounded-md border border-border p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Persona
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <LabelWithHelp
                            htmlFor="new-first-name"
                            label="Nombre"
                            help="Opcional: con el correo alcanza para crear la cuenta. El guardia completa sus datos al entrar por primera vez."
                          />
                          <Input
                            id="new-first-name"
                            value={form.firstName}
                            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                            placeholder="Opcional"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="new-last-name">Apellido</Label>
                          <Input
                            id="new-last-name"
                            value={form.lastName}
                            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                            placeholder="Opcional"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="new-document">Documento</Label>
                          <Input
                            id="new-document"
                            value={form.documentNumber}
                            onChange={(e) => setForm({ ...form, documentNumber: e.target.value })}
                            placeholder="Opcional"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="new-phone">Teléfono</Label>
                          <Input
                            id="new-phone"
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            placeholder="Opcional"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2 rounded-md border border-border p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Cuenta de acceso
                      </p>
                      <div className="space-y-1">
                        <LabelWithHelp
                          htmlFor="new-email"
                          label="Correo"
                          help="La persona define su contraseña con el enlace de activación que le enviamos al crear la cuenta."
                        />
                        <Input
                          id="new-email"
                          type="email"
                          value={form.email}
                          onChange={(e) => {
                            setForm({ ...form, email: e.target.value });
                            setCreateFieldErrors((prev) => ({ ...prev, email: '' }));
                          }}
                          {...fieldA11y('new-email', createFieldErrors.email)}
                        />
                        {createFieldErrors.email && (
                          <p id="new-email-error" role="alert" className="text-xs text-destructive">
                            {createFieldErrors.email}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="new-role">Rol</Label>
                      <Select
                        value={form.role}
                        onValueChange={(v) => {
                          setForm({ ...form, role: v, unitId: '' });
                          if (v === 'org_admin') setCommunityIds([]);
                          setCreateFieldErrors({});
                        }}
                      >
                        <SelectTrigger id="new-role">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {assignableRoles.map((role) => (
                            <SelectItem key={role} value={role}>
                              {ROLE_LABELS[role] ?? role}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {form.role !== 'org_admin' && (
                      <div className="space-y-1">
                        <LabelWithHelp
                          label="Comunidades"
                          help="Un guardia o un administrador puede cubrir más de una comunidad. El residente, el propietario y el inquilino van a una sola: su unidad pertenece a una comunidad."
                        />
                        <div className="grid max-h-40 gap-1 overflow-y-auto rounded border border-border p-2">
                          {communities.map((c) => (
                            <label key={c.id} className="flex items-center gap-2 text-xs">
                              <input
                                type="checkbox"
                                checked={communityIds.includes(c.id)}
                                onChange={(event) => {
                                  setCommunityIds((current) =>
                                    event.target.checked
                                      ? [...current, c.id]
                                      : current.filter((id) => id !== c.id),
                                  );
                                  // La unidad es de una comunidad concreta: al cambiarlas
                                  // deja de valer y se elige de nuevo.
                                  setForm((current) => ({ ...current, unitId: '' }));
                                  setCreateFieldErrors((prev) => ({
                                    ...prev,
                                    community: '',
                                    unit: '',
                                  }));
                                }}
                              />
                              {c.name}
                            </label>
                          ))}
                        </div>
                        {createFieldErrors.community && (
                          <p role="alert" className="text-xs text-destructive">
                            {createFieldErrors.community}
                          </p>
                        )}
                        {createFieldErrors.unit && communityIds.length > 1 && (
                          <p role="alert" className="text-xs text-destructive">
                            {createFieldErrors.unit}
                          </p>
                        )}
                      </div>
                    )}
                    {wantsUnit && communityIds.length === 1 && (
                      <div className="space-y-1">
                        <Label htmlFor="new-unit">Unidad</Label>
                        <Select
                          value={form.unitId || 'none'}
                          onValueChange={(v) => {
                            setForm({ ...form, unitId: v === 'none' ? '' : v });
                            setCreateFieldErrors((prev) => ({ ...prev, unit: '' }));
                          }}
                        >
                          <SelectTrigger
                            id="new-unit"
                            {...fieldA11y('new-unit', createFieldErrors.unit)}
                          >
                            <SelectValue placeholder="Elige la unidad" />
                          </SelectTrigger>
                          <SelectContent>
                            {units.map((u) => (
                              <SelectItem key={u.id} value={u.id}>
                                {u.code}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {createFieldErrors.unit && (
                          <p id="new-unit-error" role="alert" className="text-xs text-destructive">
                            {createFieldErrors.unit}
                          </p>
                        )}
                      </div>
                    )}
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}
                    <Button type="submit" className="mt-2" disabled={creating}>
                      {creating ? 'Creando…' : 'Crear'}
                    </Button>
                  </form>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <RiSearchLine className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por correo, nombre o documento"
              className="pl-9"
              aria-label="Buscar usuarios por correo, nombre o documento"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value as 'all' | 'active' | 'inactive');
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-40" aria-label="Filtrar usuarios por estado">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="active">Activos</SelectItem>
              <SelectItem value="inactive">Inactivos</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setPage(1);
            }}
            disabled={!search && statusFilter === 'all'}
          >
            Limpiar
          </Button>
        </div>

        {actionNotice && (
          <Alert>
            <AlertTitle>Cambio aplicado</AlertTitle>
            <AlertDescription>{actionNotice}</AlertDescription>
            <AlertAction>
              <Button type="button" variant="ghost" size="sm" onClick={() => setActionNotice(null)}>
                Descartar
              </Button>
            </AlertAction>
          </Alert>
        )}

        {actionError && (
          <Alert variant="destructive">
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        )}
      </div>

      {initialLoading ? (
        <LoadingState label="Cargando usuarios…" />
      ) : (
        <div className="panel overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cuenta</TableHead>
                <TableHead>Persona</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Comunidad</TableHead>
                <TableHead>
                  <div className="flex items-center gap-1.5">
                    <span>Membresía</span>
                    <HelpHint label="Membresía" side="bottom">
                      El selector de rol cambia el rol sin tocar la asignación: para ascender a
                      alguien busca «Admin comunidad» o «Admin organización». «Quitar asignación»
                      borra solo esa membresía y la persona sigue en la lista sin rol.
                    </HelpHint>
                  </div>
                </TableHead>
                <TableHead>
                  <div className="flex items-center gap-1.5">
                    <span>Acciones</span>
                    <HelpHint label="Acciones" mode="popover" side="bottom">
                      <span className="block space-y-1 text-sm">
                        <span className="block">
                          Agregar asignación: crea una membresía nueva en una comunidad.
                        </span>
                        <span className="block">
                          Inactivar: suspende la asignación sin borrarla. La persona deja de entrar
                          con ese rol, pero el rol, la comunidad, la unidad y el puesto quedan
                          guardados para reactivarla después.
                        </span>
                        <span className="block">
                          Quitar asignación: borra solo esa membresía. La cuenta se conserva y la
                          persona queda en la lista sin rol hasta que le asignes uno.
                        </span>
                        <span className="block">
                          Eliminar usuario: borra la cuenta completa y todas sus asignaciones. No se
                          puede deshacer.
                        </span>
                      </span>
                    </HelpHint>
                  </div>
                </TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fetchError && (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center">
                    <p className="text-sm text-destructive" role="alert">
                      {fetchError}
                    </p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={fetchUsers}>
                      Reintentar
                    </Button>
                  </TableCell>
                </TableRow>
              )}

              {!fetchError && users.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No hay usuarios para mostrar
                  </TableCell>
                </TableRow>
              )}

              {!fetchError &&
                users.map((u) => {
                  const memberships: (MembershipView | null)[] =
                    u.memberships.length > 0 ? u.memberships : [null];

                  return memberships.map((m, index) => {
                    const rowSpan = memberships.length;
                    const canManageMembership = Boolean(m && assignableRoles.includes(m.role));

                    return (
                      <TableRow key={`${u.id}-${m?.id ?? 'none'}`} className="h-10">
                        {index === 0 && (
                          <>
                            <TableCell rowSpan={rowSpan} className="py-2 align-top font-medium">
                              <div className="flex flex-wrap items-center gap-1">
                                <span>{u.email}</span>
                                {u.mustChangePassword && u.active && (
                                  <Badge variant="warning" className="text-[10px]">
                                    cambio pendiente
                                  </Badge>
                                )}
                                {u.pendingActivation && u.active && (
                                  <Badge variant="warning" className="text-[10px]">
                                    activación pendiente
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell rowSpan={rowSpan} className="py-2 align-top">
                              <div className="flex flex-col">
                                <span>{u.personName ?? u.name}</span>
                                {u.personPhone && (
                                  <span className="text-[11px] text-muted-foreground">
                                    {u.personPhone}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell rowSpan={rowSpan} className="py-2 align-top">
                              {u.personDocumentNumber ?? (
                                <span className="text-muted-foreground/60">—</span>
                              )}
                            </TableCell>
                          </>
                        )}

                        <TableCell className="py-2 align-top">
                          {m?.communityName ?? <span className="text-muted-foreground/60">—</span>}
                        </TableCell>

                        <TableCell className="py-2 align-top">
                          {u.isPlatformAdmin ? (
                            <Badge variant="outline" className="text-[10px]">
                              platform admin
                            </Badge>
                          ) : m ? (
                            <div className="flex items-center gap-1.5">
                              {canManageMembership ? (
                                <Select
                                  value={m.role}
                                  onValueChange={(value) => handleRoleChange(m.id, value)}
                                >
                                  <SelectTrigger
                                    className="h-8 w-36 text-xs"
                                    aria-label={`Rol de ${u.email} en ${m.communityName ?? 'la comunidad'}`}
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {assignableRoles.map((role) => (
                                      <SelectItem key={role} value={role}>
                                        {ROLE_LABELS[role] ?? role}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <Badge
                                  variant="outline"
                                  title="Tu rol no permite cambiar este rol: necesita un administrador de la organización."
                                >
                                  {ROLE_LABELS[m.role] ?? m.role}
                                </Badge>
                              )}
                              {m.status !== 'active' && (
                                <Badge variant="secondary" className="text-[10px]">
                                  Inactiva
                                </Badge>
                              )}
                              {m.role === 'guard' && (
                                <Badge variant="outline" className="text-[10px]">
                                  {m.defaultAccessPointName ?? 'Sin puesto'}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span
                              className="text-xs text-muted-foreground"
                              title="La cuenta está en el registro de la organización pero todavía no tiene una asignación."
                            >
                              Sin rol
                            </span>
                          )}
                        </TableCell>

                        <TableCell className="py-2 align-top">
                          {/* Asignaciones → credenciales → borrar la cuenta: de lo reversible a lo definitivo. */}
                          <div className="flex flex-nowrap items-center gap-1">
                            {index === 0 && !u.isPlatformAdmin && assignableRoles.length > 0 && (
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-xs"
                                title="Agregar asignación"
                                aria-label={`Agregar asignación a ${u.email}`}
                                onClick={() => openAssignment(u)}
                              >
                                <RiUserAddLine />
                              </Button>
                            )}
                            {m &&
                              canManageMembership &&
                              m.role === 'guard' &&
                              !user?.isPlatformAdmin && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon-xs"
                                  title="Puesto por defecto"
                                  aria-label={`Puesto por defecto de ${u.email} en ${m.communityName ?? 'la comunidad'}`}
                                  onClick={() =>
                                    setWorkstationTarget({
                                      email: u.email,
                                      target: {
                                        membershipId: m.id,
                                        communityId: m.communityId,
                                        communityName: m.communityName ?? null,
                                        accessPointId: m.defaultAccessPointId ?? null,
                                      },
                                    })
                                  }
                                >
                                  <RiMapPinLine />
                                </Button>
                              )}
                            {m && canManageMembership && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                title={
                                  m.status === 'active'
                                    ? 'Inactivar asignación'
                                    : 'Reactivar asignación'
                                }
                                aria-label={
                                  m.status === 'active'
                                    ? `Inactivar asignación de ${u.email} en ${m.communityName ?? 'la comunidad'}`
                                    : `Reactivar asignación de ${u.email} en ${m.communityName ?? 'la comunidad'}`
                                }
                                onClick={() =>
                                  handleMembershipStatus(
                                    m,
                                    m.status === 'active' ? 'inactive' : 'active',
                                  )
                                }
                              >
                                {m.status === 'active' ? (
                                  <RiUserUnfollowLine />
                                ) : (
                                  <RiUserFollowLine />
                                )}
                              </Button>
                            )}
                            {m && canManageMembership && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                className="text-destructive hover:text-destructive"
                                title="Quitar asignación"
                                aria-label={`Quitar la asignación de ${u.email} en ${m.communityName ?? 'la organización'}; la cuenta se conserva sin rol`}
                                onClick={() => setDeleteTarget({ user: u, membership: m })}
                              >
                                <RiUserMinusLine />
                              </Button>
                            )}
                            {index === 0 && canResendActivation(u) && (
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-xs"
                                title="Reenviar activación"
                                aria-label={`Reenviar activación de ${u.email}`}
                                onClick={() => {
                                  setActionError('');
                                  setActivationTarget(u);
                                }}
                              >
                                <RiMailSendLine />
                              </Button>
                            )}
                            {index === 0 && canResetUser(u) && (
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-xs"
                                title="Cambiar contraseña"
                                aria-label={`Cambiar contraseña de ${u.email}`}
                                onClick={() => openResetDialog(u)}
                              >
                                <RiLockPasswordLine />
                              </Button>
                            )}
                            {index === 0 && canDeleteUser(u) && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                className="text-destructive hover:text-destructive"
                                title="Eliminar usuario"
                                aria-label={`Eliminar la cuenta de ${u.email}`}
                                onClick={() => {
                                  setActionError('');
                                  setActionNotice(null);
                                  setDeleteUserEmail('');
                                  setDeleteUserTarget(u);
                                }}
                              >
                                <RiDeleteBinLine />
                              </Button>
                            )}
                            {!m && (u.isPlatformAdmin || assignableRoles.length === 0) && (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </div>
                        </TableCell>

                        {index === 0 && (
                          <TableCell rowSpan={rowSpan} className="py-2 align-top">
                            <Badge asChild variant={u.active ? 'success' : 'secondary'}>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={u.active}
                                aria-label={`${u.active ? 'Desactivar' : 'Activar'} usuario ${u.email}`}
                                title={
                                  u.active
                                    ? `${u.email} está activo. Pulsa para desactivarlo.`
                                    : `${u.email} está inactivo. Pulsa para activarlo.`
                                }
                                onClick={() => handleToggleActive(u)}
                                className="relative cursor-pointer hover:brightness-95"
                              >
                                {/* La etiqueta más larga reserva el ancho: al pasar a inactivo la columna no se mueve. */}
                                <span className="invisible" aria-hidden="true">
                                  Inactivo
                                </span>
                                <span className="absolute inset-0 flex items-center justify-center">
                                  {u.active ? 'Activo' : 'Inactivo'}
                                </span>
                              </button>
                            </Badge>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  });
                })}
            </TableBody>
          </Table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Quitar asignación"
        description={`Se elimina solo la asignación de ${
          ROLE_LABELS[deleteTarget?.membership.role ?? ''] ?? deleteTarget?.membership.role ?? ''
        } de ${deleteTarget?.user.email ?? ''} en ${
          deleteTarget?.membership.communityName ?? 'la organización'
        }. La cuenta sigue existiendo y la persona queda en la lista sin rol: asígnale uno cuando quieras. Para borrar la cuenta completa usa «Eliminar usuario».`}
        confirmLabel="Quitar asignación"
        destructive
        pending={deleting}
        onConfirm={() => void handleDeleteMembership()}
      />

      <Dialog
        open={Boolean(deleteUserTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteUserTarget(null);
            setDeleteUserEmail('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar usuario</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleDeleteUser} className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Se borra la cuenta{' '}
              <span className="font-medium text-foreground">{deleteUserTarget?.email}</span> y todas
              sus asignaciones. El historial de accesos se conserva, pero la cuenta y su contraseña
              desaparecen: no se puede deshacer.
            </p>
            <div className="space-y-1">
              <Label htmlFor="delete-user-email">Escribe el correo para confirmar</Label>
              <Input
                id="delete-user-email"
                value={deleteUserEmail}
                onChange={(event) => setDeleteUserEmail(event.target.value)}
                placeholder={deleteUserTarget?.email ?? ''}
                autoComplete="off"
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                Si solo querías cambiarle el rol o la comunidad, cancela y usa «Quitar asignación» o
                «Agregar asignación» en lugar de borrar la cuenta.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setDeleteUserTarget(null);
                  setDeleteUserEmail('');
                }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={
                  deletingUser ||
                  deleteUserEmail.trim().toLowerCase() !==
                    (deleteUserTarget?.email ?? '').toLowerCase()
                }
              >
                {deletingUser ? 'Eliminando…' : 'Eliminar usuario'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <WorkstationDialog
        open={Boolean(workstationTarget)}
        onOpenChange={(open) => {
          if (!open) setWorkstationTarget(null);
        }}
        userEmail={workstationTarget?.email ?? ''}
        target={workstationTarget?.target ?? null}
        onSaved={fetchUsers}
      />

      <Dialog
        open={Boolean(assignmentUser)}
        onOpenChange={(open) => {
          if (!open) setAssignmentUser(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agregar asignación</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddAssignment} className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Usuario: <span className="font-medium text-foreground">{assignmentUser?.email}</span>
            </p>
            <div className="space-y-1">
              <Label htmlFor="assignment-community">Comunidad</Label>
              <Select
                value={assignmentForm.communityId || 'none'}
                onValueChange={(value) =>
                  setAssignmentForm({
                    ...assignmentForm,
                    communityId: value === 'none' ? '' : value,
                    locationUnitId: '',
                  })
                }
              >
                <SelectTrigger id="assignment-community">
                  <SelectValue placeholder="Elige una comunidad" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin comunidad</SelectItem>
                  {communities.map((community) => (
                    <SelectItem key={community.id} value={community.id}>
                      {community.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="assignment-role">Rol</Label>
              <Select
                value={assignmentForm.role}
                onValueChange={(value) => setAssignmentForm({ ...assignmentForm, role: value })}
              >
                <SelectTrigger id="assignment-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {assignableRoles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {ROLE_LABELS[role] ?? role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!user?.isPlatformAdmin && activeMembership?.role === 'community_admin' && (
                <p className="text-xs text-muted-foreground">
                  Solo un administrador de la organización puede asignar «Admin comunidad» o «Admin
                  organización». Para ascender a alguien a administrador, pídelo a un administrador
                  de la organización: no hace falta quitarle la asignación.
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="assignment-unit">Unidad (opcional)</Label>
              <Select
                value={assignmentForm.locationUnitId || 'none'}
                onValueChange={(value) =>
                  setAssignmentForm({
                    ...assignmentForm,
                    locationUnitId: value === 'none' ? '' : value,
                  })
                }
                disabled={!assignmentForm.communityId}
              >
                <SelectTrigger id="assignment-unit">
                  <SelectValue placeholder="Sin unidad" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin unidad</SelectItem>
                  {assignmentUnits.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={assignmentSaving || !assignmentForm.communityId}>
              {assignmentSaving ? 'Guardando…' : 'Agregar'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={resetTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setResetTarget(null);
            setResetResult(null);
            setResetPassword('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambiar contraseña</DialogTitle>
          </DialogHeader>
          {resetResult ? (
            <div className="space-y-3">
              <p className="text-sm">
                Cambio de contraseña de <span className="font-medium">{resetTarget?.email}</span>.
                Sus sesiones abiertas quedaron revocadas.
              </p>
              {resetResult === 'link-sent' ? (
                <p className="rounded-xl bg-muted px-3 py-2 text-sm">
                  Enviamos el enlace al correo. La persona define su contraseña desde ahí: nadie más
                  la conoce.
                </p>
              ) : (
                <code className="block rounded-xl bg-muted px-3 py-2 font-mono text-sm">
                  {resetResult}
                </code>
              )}
              <div className="flex items-center gap-2">
                {resetResult !== 'link-sent' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => navigator.clipboard.writeText(resetResult)}
                  >
                    Copiar
                  </Button>
                )}
                <Button type="button" size="sm" onClick={() => setResetTarget(null)}>
                  Listo
                </Button>
              </div>
              {resetMustChange && (
                <p className="text-xs text-muted-foreground">
                  Deberá cambiarla en el próximo ingreso: el resto de la plataforma queda bloqueado
                  hasta entonces.
                </p>
              )}
            </div>
          ) : (
            <form className="space-y-3" onSubmit={submitReset} noValidate>
              <div className="space-y-1">
                <Label htmlFor="reset-mode">Cómo se define</Label>
                <Select
                  value={resetMode}
                  onValueChange={(value) => setResetMode(value as 'direct' | 'link')}
                >
                  <SelectTrigger id="reset-mode" aria-label="Cómo se define la contraseña">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="direct">Contraseña temporal (yo la defino)</SelectItem>
                    <SelectItem value="link">Enlace por correo (la define la persona)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {resetMode === 'link' && (
                <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">
                  Se envía el enlace de recuperación al correo registrado. Nadie que administre ve
                  la contraseña, y el cambio en el próximo ingreso queda obligatorio.
                </p>
              )}

              {resetMode === 'direct' && (
                <>
                  <div className="space-y-1">
                    <Label htmlFor="reset-temp-password">Contraseña temporal</Label>
                    <Input
                      id="reset-temp-password"
                      value={resetPassword}
                      onChange={(event) => {
                        setResetPassword(event.target.value);
                        setResetFieldErrors((prev) => ({ ...prev, password: '' }));
                      }}
                      aria-describedby={
                        resetFieldErrors.password
                          ? 'reset-temp-password-error reset-temp-password-help'
                          : 'reset-temp-password-help'
                      }
                      aria-invalid={Boolean(resetFieldErrors.password)}
                    />
                    {resetFieldErrors.password && (
                      <p
                        id="reset-temp-password-error"
                        role="alert"
                        className="text-xs text-destructive"
                      >
                        {resetFieldErrors.password}
                      </p>
                    )}
                    <p id="reset-temp-password-help" className="text-xs text-muted-foreground">
                      Al menos ocho caracteres. Entrégasela a la persona por un canal directo.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="reset-temp-repeat">Repite la contraseña</Label>
                    <Input
                      id="reset-temp-repeat"
                      value={resetRepeat}
                      onChange={(event) => {
                        setResetRepeat(event.target.value);
                        setResetFieldErrors((prev) => ({ ...prev, repeat: '' }));
                      }}
                      {...fieldA11y('reset-temp-repeat', resetFieldErrors.repeat)}
                    />
                    {resetFieldErrors.repeat && (
                      <p
                        id="reset-temp-repeat-error"
                        role="alert"
                        className="text-xs text-destructive"
                      >
                        {resetFieldErrors.repeat}
                      </p>
                    )}
                  </div>
                  <label className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4"
                      checked={resetMustChange}
                      onChange={(event) => setResetMustChange(event.target.checked)}
                    />
                    <span>
                      Obligar a cambiar la contraseña en el próximo ingreso
                      <span className="block text-xs text-muted-foreground">
                        Si lo desactivas, la persona podrá seguir usando la temporal.
                      </span>
                    </span>
                  </label>
                </>
              )}
              {actionError && <p className="text-sm text-destructive">{actionError}</p>}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setResetTarget(null)}
                  disabled={resetBusy}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={resetBusy}>
                  {resetBusy
                    ? 'Guardando…'
                    : resetMode === 'link'
                      ? 'Enviar enlace'
                      : 'Definir contraseña'}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={activationTarget !== null}
        onOpenChange={(open) => {
          if (!open) setActivationTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reenviar activación</DialogTitle>
          </DialogHeader>
          <p className="text-sm">
            Se enviará un enlace nuevo a{' '}
            <span className="font-medium">{activationTarget?.email}</span>. El enlace anterior deja
            de funcionar.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setActivationTarget(null)}
              disabled={activationBusy}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => activationTarget && handleResendActivation(activationTarget)}
              disabled={activationBusy}
            >
              {activationBusy ? 'Enviando…' : 'Reenviar'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={activationResult !== null}
        onOpenChange={(open) => {
          if (!open) setActivationResult(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Activación</DialogTitle>
          </DialogHeader>
          {activationResult?.sent ? (
            <p className="text-sm">
              Enviamos el enlace de activación a{' '}
              <span className="font-medium">{activationResult?.email}</span>.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-sm">
                La cuenta de <span className="font-medium">{activationResult?.email}</span> todavía
                espera activación, pero el correo no pudo enviarse. Comparte este enlace una sola
                vez:
              </p>
              <code className="block break-all rounded-xl bg-muted px-3 py-2 font-mono text-sm">
                {activationResult?.url}
              </code>
              <p className="text-xs text-muted-foreground">
                Vence en 60 minutos y no se puede volver a mostrar.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigator.clipboard.writeText(activationResult?.url ?? '')}
              >
                Copiar
              </Button>
            </div>
          )}
          <div className="flex justify-end">
            <Button type="button" size="sm" onClick={() => setActivationResult(null)}>
              Listo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm font-mono">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            ‹
          </Button>
          <span className="text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            ›
          </Button>
        </div>
      )}
    </div>
  );
}
