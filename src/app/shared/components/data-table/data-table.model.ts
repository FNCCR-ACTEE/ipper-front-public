export interface ActeeDataTableDataConfiguration<T = unknown> {
  id: string;
  data: T;
  isExpanded?: boolean;
  isSubRow?: boolean;
  isError?: boolean;
  /** Ligne parente repliable. `false` masque le chevron (année sans livraison). */
  canExpand?: boolean;
  /** Ligne de regroupement : fond distinct des sous-lignes. */
  isGroup?: boolean;
}

export type ActeeDataTableRowSizeFn<T = unknown> = (
  row: ActeeDataTableDataConfiguration<T>,
  index: number,
) => number;

export interface ActeeDataTableHeaderConfiguration {
  title: string;
  tooltip?: string;
  /** Largeur fixe de la colonne (ex. `'200px'`). Ignorée quand un `#header` personnalisé est projeté. */
  width?: string;
}

/**
 * Contexte exposé au template d'en-tête projeté (`<ng-template #header>`).
 * Permet à un en-tête personnalisé de réutiliser les colonnes et le tri du composant.
 */
export interface ActeeDataTableHeaderContext {
  columns: ActeeDataTableHeaderConfiguration[];
  sortValue: { active: string | null; direction: 'asc' | 'desc' };
  sortable: boolean;
  displaySortable: boolean;
  expandable: boolean;
  columnIds: string[];
  sort: (columnTitle: string) => void;
}

export interface ActeeDataTableRowContext<T = unknown> {
  row: ActeeDataTableDataConfiguration<T>;
  index: number;
  columnIds: string[];
}

export interface ActeeDataTableRowRenderContext {
  row: ActeeDataTableDataConfiguration<unknown>;
  /** Index dans `renderedData()`, jamais la position dans la fenêtre virtualisée. */
  index: number;
  dataIndex: number | null;
  ariaRowIndex: number | null;
}
