import { eq } from 'drizzle-orm';
import { createDb } from '@porteria/database';
import { locationUnits } from '@porteria/database/schema';

const db = createDb();

/**
 * Ruta legible de un nodo: de la sección (nivel 1) a la unidad, sin el nombre
 * de la estructura. Una comunidad tiene una sola estructura, así que su nombre
 * (`Estructura principal`) no aporta ubicación y sólo ensuciaba el destino que
 * lee el guardia.
 */
export async function buildLocationPath(locationUnitId: string): Promise<string | null> {
  const [unit] = await db
    .select({ name: locationUnits.name, parentId: locationUnits.parentId })
    .from(locationUnits)
    .where(eq(locationUnits.id, locationUnitId))
    .limit(1);

  if (!unit) return null;

  const parts = [unit.name];
  let parentId: string | null = unit.parentId;

  for (let depth = 0; depth < 10; depth += 1) {
    if (!parentId) break;
    const currentId = parentId;
    const [parent] = await db
      .select({ name: locationUnits.name, parentId: locationUnits.parentId })
      .from(locationUnits)
      .where(eq(locationUnits.id, currentId))
      .limit(1);
    if (!parent) break;
    parts.unshift(parent.name);
    parentId = parent.parentId;
  }

  return parts.join(' / ');
}
