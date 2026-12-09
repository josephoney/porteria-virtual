const RESIDENT_ROLES = new Set(['owner', 'tenant', 'resident']);
const GUARD_ROLES = new Set(['guard']);

export type AppMode = 'resident' | 'guard' | 'none';

export function modeForRole(role: string): AppMode {
  if (RESIDENT_ROLES.has(role)) return 'resident';
  if (GUARD_ROLES.has(role)) return 'guard';
  return 'none';
}

/**
 * Destino después de entrar: la app siempre abre en la pestaña Inicio.
 *
 * Antes devolvía `/home` para el residente y `/scan` para el guardia; ahora los
 * dos roles entran por la misma pestaña y la barra inferior decide qué más
 * pueden ver. Un rol sin modo no puede usar la app y va a la pantalla de aviso.
 */
export function homeForRole(role: string): '/inicio' | '/no-mode' {
  return modeForRole(role) === 'none' ? '/no-mode' : '/inicio';
}
