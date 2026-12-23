import { computed, inject, Injectable, Provider, signal } from '@angular/core';
import { viewFiltersToSave } from '@domains/view-filters/view-filters.utils';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import {
  MANAGE_FILTER_VIEWS_CONFIG,
  ManageFilterViewsConfig,
  ManageFilterViewsDraftItem,
  ManageFilterViewsRow,
} from '@features/manage-filter-views/manage-filter-views.models';
import { ManageFilterViewsStore } from '@features/manage-filter-views/manage-filter-views.store';
import { ManageFilterViewsModalComponent } from '@features/manage-filter-views/ui/manage-filter-views-modal/manage-filter-views-modal.component';
import { injectModal } from '@shared/components/modal/modal.service';
import { DeleteFilteredViewComponent } from '@shared/components/table-toolbar/modals/delete-filtered-view/delete-filtered-view.component';
import {
  SaveFilteredViewComponent,
  SaveFilteredViewModalResult,
} from '@shared/components/table-toolbar/modals/save-filtered-view/save-filtered-view.component';

type PendingAction = () => Promise<boolean>;

@Injectable()
export class ManageFilterViewsFacade {
  private readonly _store = inject(ManageFilterViewsStore);
  private readonly _viewFiltersStore = inject(ViewFiltersStore);
  private readonly _config = inject(MANAGE_FILTER_VIEWS_CONFIG);
  private readonly _modal = injectModal();
  private readonly _draft = signal<ManageFilterViewsDraftItem[]>([]);
  private _pendingAction: PendingAction | undefined;

  public readonly rows = computed<ManageFilterViewsRow[]>(() => {
    const views = this._store.views();
    const viewById = new Map(views.map((view) => [view.id, view]));
    const draftIds = new Set(this._draft().map(({ id }) => id));
    const toRow = (id: string, displayed: boolean): ManageFilterViewsRow[] => {
      const view = viewById.get(id);
      return view
        ? [
            {
              id,
              name: view.name,
              count: this._config.countResults(view),
              displayed,
            },
          ]
        : [];
    };
    return [
      ...this._draft().flatMap(({ id, displayed }) => toRow(id, displayed)),
      ...views.filter(({ id }) => !draftIds.has(id)).flatMap(({ id }) => toRow(id, true)),
    ];
  });

  public async open(): Promise<void> {
    this._draft.set(
      this._store.views().map(({ id, isHidden }) => ({ id, displayed: !isHidden })),
    );
    let reopen = true;
    while (reopen) {
      await this._modal.open({
        type: 'open',
        component: ManageFilterViewsModalComponent,
        title: 'Gérer mes vues sauvegardées',
      });
      const action = this._pendingAction;
      this._pendingAction = undefined;
      reopen = action ? await action() : false;
    }
    this._draft.set([]);
  }

  public move(previousIndex: number, currentIndex: number): void {
    const rows = this.rows();
    if (
      previousIndex === currentIndex ||
      !rows[previousIndex] ||
      currentIndex < 0 ||
      currentIndex >= rows.length
    ) {
      return;
    }
    const items = rows.map(({ id, displayed }) => ({ id, displayed }));
    const [moved] = items.splice(previousIndex, 1);
    items.splice(currentIndex, 0, moved);
    this._draft.set(items);
  }

  public setDisplayed(id: string, displayed: boolean): void {
    this._draft.set(
      this.rows().map((row) => ({
        id: row.id,
        displayed: row.id === id ? displayed : row.displayed,
      })),
    );
  }

  public rename(id: string): void {
    this._closeThen(async () => {
      const view = this._store.viewFiltersById()[id];
      if (!view) return true;
      const result = await this._modal.open<SaveFilteredViewModalResult>({
        type: 'open',
        component: SaveFilteredViewComponent,
        title: 'Sauvegarder cette vue',
        data: { viewFilterName: view.name, viewFilterIcon: view.icon },
      });
      if (result) {
        await this._viewFiltersStore.update({
          ...view,
          name: result.name,
          icon: result.icon,
        });
      }
      return true;
    });
  }

  public duplicate(id: string): void {
    this._closeThen(async () => {
      const view = this._store.viewFiltersById()[id];
      if (!view) return true;
      const result = await this._modal.open<SaveFilteredViewModalResult>({
        type: 'open',
        component: SaveFilteredViewComponent,
        title: 'Sauvegarder cette vue',
        data: {
          viewFilterName: view.name,
          viewFilterIcon: view.icon,
          existingViewFilterNames: this._store.viewNames(),
        },
      });
      if (result) {
        await this._viewFiltersStore.create({
          ...view,
          name: result.name,
          icon: result.icon,
          filters: {
            entity: view.filters?.entity ?? this._config.entity,
            filters: view.filters?.filters ?? [],
            sort: view.filters?.sort ?? [],
          },
        });
      }
      return true;
    });
  }

  public delete(id: string): void {
    this._closeThen(async () => {
      const confirmed = await this._modal.open<boolean>({
        type: 'open',
        component: DeleteFilteredViewComponent,
        title: 'Supprimer le filtre',
      });
      if (confirmed) {
        const response = await this._viewFiltersStore.delete(id);
        if (response.status === 'success') {
          this._draft.update((draft) => draft.filter((item) => item.id !== id));
        }
      }
      return true;
    });
  }

  public confirm(): void {
    this._closeThen(async () => {
      const views = viewFiltersToSave(
        this._store.views(),
        this.rows().map(({ id, displayed }) => ({ id, isHidden: !displayed })),
      );
      if (views.length > 0) {
        await this._viewFiltersStore.saveDisplay(views);
      }
      return false;
    });
  }

  public cancel(): void {
    this._modal.close();
  }

  private _closeThen(action: PendingAction): void {
    this._pendingAction = action;
    this._modal.close();
  }
}

/**
 * Fournit la gestion des vues à une page hôte. La factory s'exécute dans un contexte
 * d'injection : elle peut `inject()` le store qui sait compter les résultats d'une vue.
 *
 * @example
 * ```ts
 * providers: [
 *   SiteTableStore,
 *   provideManageFilterViews(() => {
 *     const tableStore = inject(SiteTableStore);
 *     return {
 *       entity: SITES_VIEW_FILTERS_ENTITY,
 *       countResults: (view) => tableStore.countSitesMatchingFilters(…),
 *     };
 *   }),
 * ]
 * ```
 */
export function provideManageFilterViews(
  config: () => ManageFilterViewsConfig,
): Provider[] {
  return [
    { provide: MANAGE_FILTER_VIEWS_CONFIG, useFactory: config },
    ManageFilterViewsStore,
    ManageFilterViewsFacade,
  ];
}
