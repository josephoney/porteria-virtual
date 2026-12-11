/**
 * Nombres de lugar que devuelve el mapa (Nominatim/OSM).
 *
 * OSM a veces agrega la categoría al nombre del asentamiento —"Bogotá ciudad",
 * "Medellín municipio"—; al perfil de la comunidad llega sólo el nombre.
 */
const PLACE_SUFFIXES = [' ciudad', ' municipio', ' city', ' town'];

export function cleanPlaceName(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  const suffix = PLACE_SUFFIXES.find((candidate) => lower.endsWith(candidate));
  return suffix ? trimmed.slice(0, trimmed.length - suffix.length).trim() : trimmed;
}

/**
 * "Ciudad, Departamento" sin repetir la ciudad: si el departamento ya la
 * menciona al inicio ("Bogotá, Distrito Capital"), alcanza con el departamento.
 */
export function placeLabel(parts: {
  municipality?: string | null;
  department?: string | null;
  country?: string | null;
}): string | null {
  const city = cleanPlaceName(parts.municipality);
  const region = cleanPlaceName(parts.department);
  if (city && region) {
    return region.toLowerCase().startsWith(city.toLowerCase()) ? region : `${city}, ${region}`;
  }
  return city || region || parts.country?.trim() || null;
}
