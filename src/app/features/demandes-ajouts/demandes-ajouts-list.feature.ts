import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { computed, inject, ResourceRef } from '@angular/core';
import {
  patchState,
  signalStoreFeature,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { EventCreator } from '@ngrx/signals/events';
import { getUserRoleDisplayLabel } from '@domains/admin/utilisateurs/utilisateurs.utils';
import { DemandeAcces } from '@domains/admin/demandes-acces/demandes-acces.models';
import { DemandeCreationOp } from '@domains/admin/demandes-ajout/demandes-ajout.models';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import { withResource } from '@shared/tools/signal-store-features';
import {
  applyFilters,
  applySorts,
  getSortTogglesActive,
  getSortValue,
} from '@shared/tools/filter-sort.utils';
import { Tools } from '@shared/tools/tools';
import {
  FilterCondition,
  FilterSortConfig,
  SortCondition,
  SortDirection,
} from '@shared/types/filter-sort.types';
import {
  DEMANDE_STATUT_OPTIONS,
  DemandeAjoutOpRow,
  DemandeAjoutOpStatut,
  DemandesAjoutsTab,
} from './demandes-ajouts.model';
import { DemandesAjoutsTabsStore } from './demandes-ajouts-tabs.store';

export interface DemandesAjoutsListConfig<T> {
  tab: DemandesAjoutsTab;
  filterSortConfig: FilterSortConfig;
  createResource: () => ResourceRef<T[]>;
  toRow: (item: T) => DemandeAjoutOpRow;
  reloadEvents: EventCreator<string, void>[];
}

interface DemandesAjoutsListState {
  searchQuery: string;
  statutFilter: DemandeAjoutOpStatut | null;
  filters: FilterCondition[];
  sorts: SortCondition[];
  filterSortConfig: FilterSortConfig;
}

export function withDemandesAjoutsList<T>(config: DemandesAjoutsListConfig<T>) {
  return signalStoreFeature(
    withState<DemandesAjoutsListState>({
      searchQuery: '',
      statutFilter: null,
      filters: [],
      sorts: [],
      filterSortConfig: config.filterSortConfig,
    }),
    withProps(() => ({
      _tabsStore: inject(DemandesAjoutsTabsStore),
    })),
    withResource(() => config.createResource(), { name: 'demandes' }),
    withComputed((store) => ({
      isLoading: computed(() => store.demandesIsLoading()),
      filterCount: computed(() => store.filters().length),
      sortCount: computed(() => store.sorts().length),
      sortValue: computed(() => getSortValue(store.sorts())),
      sortTogglesActive: computed(() => getSortTogglesActive(store.sorts())),
      statutOptions: computed(() => DEMANDE_STATUT_OPTIONS),
      rows: computed<DemandeAjoutOpRow[]>(() => {
        const rows = (store.demandesValue() ?? []).map((demande) =>
          config.toRow(demande),
        );
        const searched = rows.filter((row) => matchesSearch(row, store.searchQuery()));
        const statut = store.statutFilter();
        const byStatut = statut
          ? searched.filter((row) => row.statut === statut)
          : searched;
        const filtered = applyFilters(
          byStatut,
          store.filters(),
          store.filterSortConfig(),
        );
        return applySorts(filtered, store.sorts(), store.filterSortConfig());
      }),
    })),
    withComputed((store) => ({
      resultsCount: computed(() => store.rows().length),
      dataTable: computed<ActeeDataTableDataConfiguration<DemandeAjoutOpRow>[]>(() =>
        store.rows().map((row) => ({ id: row.id, data: row })),
      ),
    })),
    withMethods((store) => ({
      setSearchQuery(query: string): void {
        patchState(store, { searchQuery: query });
      },
      setStatutFilter(statut: DemandeAjoutOpStatut | null): void {
        patchState(store, { statutFilter: statut });
      },
      setFilters(filters: FilterCondition[]): void {
        patchState(store, { filters });
      },
      setSorts(sorts: SortCondition[]): void {
        patchState(store, { sorts });
      },
      setSimpleSorting(condition: { active: string; direction: SortDirection }): void {
        patchState(store, {
          sorts: [
            {
              id: 'simple',
              category: condition.active,
              direction: condition.direction,
              order: 0,
            },
          ],
        });
      },
      deleteSorting(): void {
        patchState(store, { sorts: [] });
      },
    })),
    withHooks({
      onInit(store) {
        store._tabsStore.setLastTab(config.tab);
      },
    }),
    withEvents((store) => [on(config.reloadEvents, () => store.demandesReload())]),
  );
}

export function demandeAccesToRow(demande: DemandeAcces): DemandeAjoutOpRow {
  return {
    id: demande.id,
    userId: demande.userId,
    requestedAt: demande.dateDemande,
    nom: demande.nom,
    prenom: demande.prenom,
    fullName: `${demande.nom}, ${demande.prenom}`,
    statut: mapStatut(demande.statut),
    role: demande.role,
    roleLabel: demande.role ? getUserRoleDisplayLabel(demande.role) : '-',
    collectivite: demande.collectivite,
    siren: demande.siren,
    email: demande.email,
  };
}

export function demandeCreationOpToRow(demande: DemandeCreationOp): DemandeAjoutOpRow {
  return {
    id: demande.id,
    userId: demande.requestedById,
    requestedAt: demande.requestedAt,
    nom: demande.requestedByNom,
    prenom: demande.requestedByPrenom,
    fullName: `${demande.requestedByNom}, ${demande.requestedByPrenom}`,
    statut: mapStatut(demande.status),
    role: null,
    roleLabel: '-',
    collectivite: demande.nom,
    siren: demande.siren,
    email: demande.requestedByEmail,
  };
}

function mapStatut(statut: DemandeAcces['statut']): DemandeAjoutOpStatut {
  switch (statut) {
    case 'accepted':
      return DemandeAjoutOpStatut.VALIDEE;
    case 'refused':
      return DemandeAjoutOpStatut.REFUSEE;
    default:
      return DemandeAjoutOpStatut.EN_ATTENTE;
  }
}

function matchesSearch(row: DemandeAjoutOpRow, query: string): boolean {
  const term = query.trim();
  if (term.length === 0) {
    return true;
  }

  const sirenTerm = Tools.normalizeSiren(term);
  const sirenMatches =
    sirenTerm.length > 0 && Tools.normalizeSiren(row.siren).includes(sirenTerm);

  return (
    sirenMatches ||
    Tools.valueIncludesTerm(row.collectivite, term) ||
    Tools.valueIncludesTerm(row.nom, term) ||
    Tools.valueIncludesTerm(row.prenom, term) ||
    Tools.valueIncludesTerm(`${row.prenom} ${row.nom}`, term) ||
    Tools.valueIncludesTerm(`${row.nom} ${row.prenom}`, term)
  );
}
