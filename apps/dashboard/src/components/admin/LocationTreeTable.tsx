import { useMemo, useState, type ReactNode } from 'react';
import { pluralizeCount, resolveLeafLevel } from '@porteria/shared';
import {
  RiAddLine,
  RiArrowDownSLine,
  RiArrowRightSLine,
  RiDeleteBinLine,
  RiInboxArchiveLine,
  RiInboxUnarchiveLine,
  RiPencilLine,
  RiTeamLine,
  RiUserAddLine,
} from '@remixicon/react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { sectionTypeLabel } from '../../lib/section-types';
import { unitInviteIssue } from '../../lib/unit-invite';

export interface LocationNode {
  id: string;
  communityId: string;
  structureId: string;
  parentId: string | null;
  levelPosition: number;
  name: string;
  code: string | null;
  sectionType: string | null;
  sectionTypeLabel: string | null;
  nodeType?: string | null;
  nodeTypeLabel?: string | null;
  branchLevelCount?: number | null;
  metadata?: { legacyType?: string | null } | null;
  status: string;
}

export interface LocationStructureInfo {
  id: string;
  levelCount: number;
  level1Name: string;
  level2Name: string | null;
  level3Name: string | null;
}

export function structureLevelName(structure: LocationStructureInfo, level: number): string {
  if (level === 1) return structure.level1Name;
  if (level === 2) return structure.level2Name ?? 'Nivel 2';
  if (level === 3) return structure.level3Name ?? 'Nivel 3';
  return `Nivel ${level}`;
}

/** Plural en español para los nombres de nivel que define el usuario. */
interface LocationTreeTableProps {
  structure: LocationStructureInfo;
  nodes: LocationNode[];
  mode: 'manage' | 'readonly';
  canInvite?: boolean;
  selectedIds?: ReadonlySet<string>;
  onToggleSelect?: (node: LocationNode) => void;
  onAdd?: (parent: LocationNode | null, level: number) => void;
  onEdit?: (node: LocationNode) => void;
  onArchive?: (node: LocationNode) => void;
  onDelete?: (node: LocationNode) => void;
  onResidents?: (node: LocationNode) => void;
  onInvite?: (node: LocationNode) => void;
}

export function LocationTreeTable({
  structure,
  nodes,
  mode,
  canInvite = false,
  selectedIds,
  onToggleSelect,
  onAdd,
  onEdit,
  onArchive,
  onDelete,
  onResidents,
  onInvite,
}: LocationTreeTableProps) {
  /** Un color de la paleta por nivel, para leer la jerarquía de un vistazo. */
  const LEVEL_COLORS = ['var(--chart-1)', 'var(--chart-5)', 'var(--chart-2)'];
  /** Acento tipografico por nivel: el peso baja a medida que se profundiza. */
  const LEVEL_TEXT = ['font-semibold tracking-tight', 'font-normal', 'italic'];

  const manage = mode === 'manage';
  const showSelection = manage && canInvite;

  /**
   * Acordeón de una sola rama: el nodo enfocado y sus ancestros quedan
   * abiertos y el resto se colapsa. Solo el nodo enfocado muestra su botón
   * de agregar, para no ofrecer por error el nivel equivocado.
   */
  const [focusedId, setFocusedId] = useState<string | null>(null);
  // El badge de nivel y el conteo se pueden ocultar por preferencia.
  const [showLevelBadge, setShowLevelBadge] = useState(false);
  const [showChildCount, setShowChildCount] = useState(true);
  const parentById = useMemo(() => {
    const map = new Map<string, string | null>();
    nodes.forEach((node) => map.set(node.id, node.parentId));
    return map;
  }, [nodes]);
  const expandedIds = useMemo(() => {
    const set = new Set<string>();
    let current = focusedId;
    while (current) {
      set.add(current);
      current = parentById.get(current) ?? null;
    }
    return set;
  }, [focusedId, parentById]);

  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, LocationNode[]>();
    [...nodes]
      .sort((left, right) => left.name.localeCompare(right.name, 'es'))
      .forEach((node) => {
        const bucket = map.get(node.parentId) ?? [];
        bucket.push(node);
        map.set(node.parentId, bucket);
      });
    return map;
  }, [nodes]);

  const roots = childrenByParent.get(null) ?? [];
  const columnCount = (manage ? 5 : 4) + (showSelection ? 1 : 0);

  function isAncestor(ancestorId: string, nodeId: string): boolean {
    let current = parentById.get(nodeId) ?? null;
    while (current) {
      if (current === ancestorId) return true;
      current = parentById.get(current) ?? null;
    }
    return false;
  }

  /**
   * Al contraer un nodo se vuelve al padre, no al inicio: así se puede abrir y
   * cerrar por partes sin perder el contexto. Abrir otra rama sigue siendo
   * excluyente.
   */
  function toggleFocused(id: string) {
    setFocusedId((current) => {
      if (current === id) return parentById.get(id) ?? null;
      if (current && isAncestor(id, current)) return parentById.get(id) ?? null;
      return id;
    });
  }

  function renderNode(node: LocationNode, depth: number): ReactNode[] {
    const children = childrenByParent.get(node.id) ?? [];
    const hasChildren = children.length > 0;
    // La rama puede terminar antes que el máximo de la estructura.
    const leafLevel = resolveLeafLevel(node.branchLevelCount, structure.levelCount);
    const canExpand = hasChildren || (manage && node.levelPosition < leafLevel);
    const isExpanded = expandedIds.has(node.id);
    const levelColor = LEVEL_COLORS[(node.levelPosition - 1) % LEVEL_COLORS.length];
    const isLeaf = node.levelPosition >= leafLevel;
    const isArchived = node.status !== 'active';
    const inviteIssue = unitInviteIssue({
      status: node.status,
      levelPosition: node.levelPosition,
      levelCount: leafLevel,
      metadata: node.metadata,
    });
    const canSelect = showSelection && !inviteIssue;
    const selected = selectedIds?.has(node.id) ?? false;
    const childLevelName =
      node.levelPosition < leafLevel ? structureLevelName(structure, node.levelPosition + 1) : null;

    const rows: ReactNode[] = [
      <TableRow
        key={node.id}
        data-node-id={node.id}
        data-level={node.levelPosition}
        className={
          `${selected ? 'bg-muted/40 ' : ''}` +
          (canExpand ? 'cursor-pointer hover:bg-muted/50' : hasChildren ? '' : 'hover:bg-muted/50')
        }
        style={{ boxShadow: `inset 3px 0 0 ${levelColor}` }}
        onClick={() => {
          if (canExpand) toggleFocused(node.id);
        }}
      >
        {showSelection && (
          <TableCell>
            <input
              type="checkbox"
              className="size-4 accent-foreground"
              checked={selected}
              disabled={!canSelect}
              title={inviteIssue ?? `Seleccionar ${node.name}`}
              aria-label={`Seleccionar ${node.name}`}
              onClick={(event) => event.stopPropagation()}
              onChange={() => onToggleSelect?.(node)}
            />
          </TableCell>
        )}
        <TableCell>
          <div className="flex min-w-0 items-center gap-2" style={{ paddingLeft: depth * 24 }}>
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: levelColor }}
            />
            {canExpand ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-expanded={isExpanded}
                aria-label={`${isExpanded ? 'Contraer' : 'Expandir'} ${node.name}`}
                onClick={(event) => {
                  event.stopPropagation();
                  toggleFocused(node.id);
                }}
              >
                {isExpanded ? <RiArrowDownSLine /> : <RiArrowRightSLine />}
              </Button>
            ) : (
              <span aria-hidden className="inline-block size-6" />
            )}
            <span
              className={
                'truncate ' +
                LEVEL_TEXT[(node.levelPosition - 1) % LEVEL_TEXT.length] +
                (isArchived ? ' text-muted-foreground line-through' : '')
              }
            >
              {node.name}
            </span>
          </div>
        </TableCell>
        {/* Columna propia para que los badges queden alineados entre filas. */}
        <TableCell className="overflow-hidden">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span
              aria-hidden={!showLevelBadge}
              className={
                'rounded-full px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground' +
                (showLevelBadge ? '' : ' invisible')
              }
              style={{ backgroundColor: `color-mix(in oklab, ${levelColor} 18%, transparent)` }}
            >
              {structureLevelName(structure, node.levelPosition)}
            </span>
            {hasChildren ? (
              <span
                aria-hidden={!showChildCount}
                className={
                  'text-xs text-muted-foreground tabular-nums' +
                  (showChildCount ? '' : ' invisible')
                }
              >
                {pluralizeCount(childLevelName ?? 'nivel', children.length)}
              </span>
            ) : (
              <span aria-hidden className="invisible text-xs">
                &nbsp;
              </span>
            )}
          </div>
        </TableCell>
        <TableCell className="truncate font-mono text-xs">
          {node.code ?? <span className="text-muted-foreground/60">—</span>}
        </TableCell>
        <TableCell>
          <div className="flex flex-wrap items-center gap-1">
            <Badge variant={node.status === 'active' ? 'success' : 'secondary'}>
              {node.status}
            </Badge>
            {(node.nodeType ?? node.sectionType) && (
              <Badge variant="outline">
                {sectionTypeLabel(
                  node.nodeType ?? node.sectionType,
                  node.nodeTypeLabel ?? node.sectionTypeLabel,
                )}
              </Badge>
            )}
          </div>
        </TableCell>
        {manage && (
          <TableCell>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                title={`Editar ${node.name}`}
                aria-label={`Editar ${node.name}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onEdit?.(node);
                }}
              >
                <RiPencilLine />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                title={isArchived ? `Restaurar ${node.name}` : `Archivar ${node.name}`}
                aria-label={isArchived ? `Restaurar ${node.name}` : `Archivar ${node.name}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onArchive?.(node);
                }}
              >
                {isArchived ? <RiInboxUnarchiveLine /> : <RiInboxArchiveLine />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                title={
                  hasChildren
                    ? `No se puede eliminar ${node.name}: tiene elementos dentro`
                    : `Eliminar ${node.name}`
                }
                aria-label={`Eliminar ${node.name}`}
                disabled={hasChildren}
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete?.(node);
                }}
              >
                <RiDeleteBinLine />
              </Button>
              {isLeaf && (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    title={inviteIssue ?? `Invitar residente a ${node.name}`}
                    aria-label={`Invitar residente a ${node.name}`}
                    disabled={Boolean(inviteIssue)}
                    onClick={(event) => {
                      event.stopPropagation();
                      onInvite?.(node);
                    }}
                  >
                    <RiUserAddLine />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    title={`Residentes de ${node.name}`}
                    aria-label={`Residentes de ${node.name}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onResidents?.(node);
                    }}
                  >
                    <RiTeamLine />
                  </Button>
                </>
              )}
            </div>
          </TableCell>
        )}
      </TableRow>,
    ];

    if (isExpanded) {
      children.forEach((child) => rows.push(...renderNode(child, depth + 1)));
    }

    // Solo el nodo enfocado ofrece agregar, y siempre el nivel siguiente.
    if (manage && childLevelName && node.id === focusedId) {
      const childColor = LEVEL_COLORS[node.levelPosition % LEVEL_COLORS.length];
      rows.push(
        <TableRow key={`add-${node.id}`} className="hover:bg-transparent">
          <TableCell colSpan={columnCount} className="py-1">
            <div style={{ paddingLeft: (depth + 1) * 24 }}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 rounded-md px-3 text-xs"
                style={{
                  borderColor: childColor,
                  backgroundColor: `color-mix(in oklab, ${childColor} 14%, transparent)`,
                }}
                onClick={(event) => {
                  event.stopPropagation();
                  onAdd?.(node, node.levelPosition + 1);
                }}
              >
                <RiAddLine style={{ color: childColor }} /> Agregar {childLevelName.toLowerCase()}
              </Button>
            </div>
          </TableCell>
        </TableRow>,
      );
    }

    return rows;
  }

  return (
    <div className="space-y-2">
      {manage && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              className="size-3.5 accent-foreground"
              checked={showLevelBadge}
              onChange={(event) => setShowLevelBadge(event.target.checked)}
            />
            Mostrar nivel
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              className="size-3.5 accent-foreground"
              checked={showChildCount}
              onChange={(event) => setShowChildCount(event.target.checked)}
            />
            Mostrar conteo
          </label>
        </div>
      )}
      <div className="panel overflow-x-auto">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              {showSelection && (
                <TableHead className="w-10">
                  <span className="sr-only">Seleccionar</span>
                </TableHead>
              )}
              <TableHead className={manage ? 'w-[38%]' : 'w-[48%]'}>Nombre</TableHead>
              <TableHead
                className={manage ? 'w-[14%] whitespace-nowrap' : 'w-[18%] whitespace-nowrap'}
              >
                Nivel
              </TableHead>
              <TableHead className={manage ? 'w-[11%]' : 'w-[14%]'}>Código</TableHead>
              <TableHead className={manage ? 'w-[16%]' : 'w-[20%]'}>Estado</TableHead>
              {manage && <TableHead className="w-[21%]">Acciones</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {roots.length === 0 && (
              <TableRow>
                <TableCell colSpan={columnCount} className="py-8 text-center text-muted-foreground">
                  Todavía no hay {structure.level1Name.toLowerCase()}s cargadas.
                </TableCell>
              </TableRow>
            )}

            {roots.flatMap((node) => renderNode(node, 0))}

            {manage && focusedId === null && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columnCount} className="py-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1.5 rounded-md px-3 text-xs"
                    style={{
                      borderColor: LEVEL_COLORS[0],
                      backgroundColor: `color-mix(in oklab, ${LEVEL_COLORS[0]} 14%, transparent)`,
                    }}
                    onClick={() => onAdd?.(null, 1)}
                  >
                    <RiAddLine style={{ color: LEVEL_COLORS[0] }} /> Agregar{' '}
                    {structure.level1Name.toLowerCase()}
                  </Button>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
