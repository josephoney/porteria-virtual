import type { GuardDetail, GuardProfile, UpdateGuardProfileDto } from '@porteria/shared';

type RequestFn = <T>(
  path: string,
  options?: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown },
) => Promise<T>;

/**
 * Perfil operativo del guardia. El mismo endpoint sirve al propio guardia
 * (`role: 'guard'` con su `personId`) y al administrador desde el dashboard.
 */
export function getGuardDetail(request: RequestFn, communityId: string, personId: string) {
  return request<GuardDetail>(`/api/communities/${communityId}/guards/${personId}`);
}

export function updateGuardProfile(
  request: RequestFn,
  communityId: string,
  personId: string,
  data: UpdateGuardProfileDto,
) {
  return request<GuardProfile>(`/api/communities/${communityId}/guards/${personId}/profile`, {
    method: 'PATCH',
    body: data,
  });
}
