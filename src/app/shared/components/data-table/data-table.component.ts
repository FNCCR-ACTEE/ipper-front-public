import { _IdGenerator } from '@angular/cdk/a11y';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  TemplateRef,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { InfiniteScrollDirective } from '@shared/directives/infinite-scroll.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ActeePaginatorComponent } from '@shared/components/paginator/paginator.component';
import { ActeeDataTableBodyComponent } from '@shared/components/data-table/body/data-table-body.component';
import { ActeeDataTableVirtualBodyComponent } from '@shared/components/data-table/body/data-table-virtual-body.component';
import {
  ActeeDataTableDataConfiguration,
  ActeeDataTableHeaderConfiguration,
  ActeeDataTableHeaderContext,
  ActeeDataTableRowContext,
  ActeeDataTableRowSizeFn,
} from '@shared/components/data-table/data-table.model';

const ROW_CLICK_IGNORED_TARGETS =
  'input:not([type="checkbox"]):not([type="radio"]), textarea, select, [aria-haspopup]';

// --size-40 + --spacing-6 : le virtualizer attend un nombre de pixels, pas un token
const DEFAULT_ROW_SIZE = 46;

/**
 * ViewEncapsulation.None est nécessaire car le contenu des lignes est projeté
 * via @ContentChild et ngTemplateOutlet depuis les composants parents.
 * Les éléments projetés conservent le contexte d'encapsulation du parent,
 * donc les styles du composant ne peuvent pas les cibler sans désactiver l'encapsulation.
 */
@Component({
  selector: 'actee-data-table',
  imports: [
    CdkScrollable,
    NgTemplateOutlet,
    IconComponent,
    TooltipDirective,
    ButtonDirective,
    InfiniteScrollDirective,
    ActeeDataTableBodyComponent,
    ActeeDataTableVirtualBodyComponent,
  ],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[attr.role]': '"table"',
  },
})
export class ActeeDataTableComponent<T = unknown> {
  private readonly _id = inject(_IdGenerator).getId('actee-data-table-');

  readonly rowClicked = output<string | number>();
  readonly loadNextRows = output<void>();
  readonly expandRow = output<string>();

  readonly sortValue = model<{ active: string | null; direction: 'asc' | 'desc' }>({
    active: null,
    direction: 'desc',
  });

  readonly headersConfig = input.required<ActeeDataTableHeaderConfiguration[]>();
  readonly data = input.required<ActeeDataTableDataConfiguration<T>[]>();
  // Show sorting icons in headers
  readonly displaySortable = input(false, { transform: booleanAttribute });
  // If true, clicking on the sort icon will sort the column. If false, the icons are disabled and we show tooltip.
  readonly sortable = input(true, { transform: booleanAttribute });
  // Tooltip message when sort icon is disabled
  readonly sortingDisabledTooltip = input<string>(
    'Un tri avancé a déjà été appliqué. Vous devez réinitialiser le tri avancé pour trier la colonne',
  );
  readonly sortingIconTooltip = input<string>('Triez les données de la colonne');
  readonly emptyTableMessage = input<string>(
    "Vous n'avez actuellement aucun item répondant à cette recherche. Veuillez vérifier les données.",
  );
  readonly selectedRowId = input<string | null>(null);
  readonly scrollToSelected = input(false, { transform: booleanAttribute });
  readonly expandable = input(false);

  /** Ne rend que les lignes visibles : la table doit être en `table-layout: fixed` (`width` ou CSS). */
  readonly virtualize = input(false, { transform: booleanAttribute });

  readonly estimatedRowSize = input<number | ActeeDataTableRowSizeFn<T>>(
    DEFAULT_ROW_SIZE,
  );

  /** À activer quand le `#header` projeté rend exactement une colonne par entrée de `headersConfig`. */
  readonly headerMatchesColumns = input(false, { transform: booleanAttribute });

  readonly rowTemp = contentChild.required<TemplateRef<ActeeDataTableRowContext>>('row');
  readonly emptyTemplate = contentChild<TemplateRef<unknown>>('emptyTemplate');
  readonly headerTemplate =
    contentChild<TemplateRef<ActeeDataTableHeaderContext>>('header');
  readonly paginator = contentChild(ActeePaginatorComponent);

  readonly columnIds = computed(() =>
    this.headersConfig().map((_, index) => `${this._id}-col-${index}`),
  );

  readonly colspan = computed(
    () => this.headersConfig().length + (this.expandable() ? 1 : 0),
  );

  readonly selectedRowIndex = computed(() => {
    if (!this.virtualize() || !this.scrollToSelected()) {
      return null;
    }
    const selectedId = this.selectedRowId();
    if (selectedId === null) {
      return null;
    }
    const index = this.renderedData().findIndex((row) => row.id === selectedId);
    return index === -1 ? null : index;
  });

  /**
   * Contexte transmis au template d'en-tête,
   * pour qu'un en-tête personnalisé puisse réutiliser les colonnes et le tri du composant.
   */
  readonly headerContext = computed<ActeeDataTableHeaderContext>(() => ({
    columns: this.headersConfig(),
    sortValue: this.sortValue(),
    sortable: this.sortable(),
    displaySortable: this.displaySortable(),
    expandable: this.expandable(),
    columnIds: this.columnIds(),
    sort: (columnTitle: string) => this.sort(columnTitle),
  }));

  readonly renderedData = computed(() =>
    this._getPaginatedData(this.data(), this.paginator()),
  );
  readonly infiniteScrollDisabled = computed(() => !!this.paginator());

  /**
   * true dès qu'une colonne définit une largeur fixe : active `table-layout: fixed`
   * pour empêcher le navigateur de recalculer les largeurs au chargement de nouvelles lignes (scroll infini).
   * Les tableaux qui ne définissent encore aucune largeur gardent leur comportement `auto` actuel.
   */
  readonly hasFixedColumns = computed(
    () => !this.headerTemplate() && this.headersConfig().some((column) => !!column.width),
  );

  readonly fixedTableMinWidth = computed(() => {
    if (!this.hasFixedColumns()) {
      return null;
    }
    const widths = this.headersConfig()
      .map((column) => column.width)
      .filter((width): width is string => !!width);
    if (this.expandable()) {
      widths.unshift('var(--size-40)');
    }
    return `calc(${[...widths, '2 * var(--spacing-16)'].join(' + ')})`;
  });

  readonly rendersColgroup = computed(
    () => !this.headerTemplate() || this.headerMatchesColumns(),
  );

  private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterRenderEffect({
      earlyRead: () => {
        return this._getRowElementToScrollTo(
          this.selectedRowId(),
          this.scrollToSelected(),
        );
      },
      write: (row) => {
        row()?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
    });

    // Effect pour synchroniser le length du paginator avec la taille des données
    effect(() => {
      this._syncPaginatorLength(this.data(), this.paginator());
    });
  }

  onRowClick(event: MouseEvent, id: string): void {
    const target = event.target as Element | null;
    if (target?.closest(ROW_CLICK_IGNORED_TARGETS)) return;

    this.rowClicked.emit(id);
  }

  /**
   * Retourne l'évenement au clic sur le chevron d'expand
   */
  expand(id: string): void {
    this.expandRow.emit(id);
  }

  /**
   * Hauteur totale d'une ligne (gap compris), seule source de vérité :
   * sert d'estimation au virtualizer et fixe la hauteur réelle via le CSS.
   */
  rowSize(row: ActeeDataTableDataConfiguration<T>, index: number): number {
    const size = this.estimatedRowSize();
    return typeof size === 'function' ? size(row, index) : size;
  }

  /**
   * Retourne "true" si la ligne est la dernière d'un sous-niveau
   */
  isLastSubItem(
    data: ActeeDataTableDataConfiguration<unknown>[] | null,
    currentIndex: number,
    currentRow: ActeeDataTableDataConfiguration<unknown>,
  ): boolean {
    if (
      currentRow['isSubRow'] === true &&
      data !== null &&
      data[currentIndex + 1] === undefined
    ) {
      return true;
    }
    return (
      data !== null &&
      data[currentIndex + 1] !== null &&
      currentRow['isSubRow'] === true &&
      !data[currentIndex + 1]['isSubRow']
    );
  }

  sort(column: string): void {
    if (!this.sortable()) {
      return;
    }
    if (this.sortValue().active === column) {
      this.sortValue.set({
        active: column,
        direction: this.sortValue().direction === 'asc' ? 'desc' : 'asc',
      });
    } else {
      this.sortValue.set({
        active: column,
        direction: 'asc',
      });
    }
  }

  /**
   * Retourne l'élément de la ligne sélectionnée pour faire défiler la table jusqu'à lui si nécessaire.
   */
  private _getRowElementToScrollTo(
    selectedId: string | null,
    shouldScroll: boolean,
  ): HTMLElement | null {
    if (selectedId !== null && shouldScroll) {
      return this._elementRef.nativeElement.querySelector<HTMLElement>(
        `tr[data-site-id="${selectedId}"]`,
      );
    }
    return null;
  }

  /**
   * Synchroniser le length du paginator avec la taille des données
   */
  private _syncPaginatorLength(
    allData: ActeeDataTableDataConfiguration<unknown>[],
    paginator: ActeePaginatorComponent | undefined,
  ): void {
    if (paginator) {
      untracked(() => {
        if (paginator.length() !== allData.length) {
          paginator.length.set(allData.length);
        }
      });
    }
  }

  /**
   * Retourne les données paginées en fonction du paginator.
   */
  private _getPaginatedData<R>(
    allData: R[],
    paginator: ActeePaginatorComponent | undefined,
  ): R[] {
    if (!paginator) {
      return allData; // Sans paginator, toutes les données
    }

    const start = paginator.pageIndex() * paginator.pageSize();
    const end = start + paginator.pageSize();
    return allData.slice(start, end);
  }
}
