import { computed, effect, inject, Injectable, untracked } from '@angular/core';
import { isEqual, omit } from 'lodash';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { SitesFiltersState } from './sites-filters.models';
import { SitesFiltersForm } from './sites-filters.form';
import { SitesFiltersStore } from './sites-filters.store';
import {
  buildSitesFilterOptions,
  conditionsToMapFilters,
  formModelToState,
  mapFiltersToConditions,
} from './sites-filters.utils';

const SURFACE_KEYS = ['surfaceMin', 'surfaceMax'] as const;

/**
 * Facade de la ligne de filtres de la page Sites, commune au tableau et à la carte :
 * le brouillon (formulaire) est appliqué au tableau affiché via `SiteHeaderFacade`,
 * et inversement (changement de vue, de tableau, « Tout effacer »).
 */
@Injectable()
export class SitesFiltersFacade {
  private readonly _store = inject(SitesFiltersStore);
  private readonly _formService = inject(SitesFiltersForm);
  private readonly _headerFacade = inject(SiteHeaderFacade);

  /** Filtres en cours de saisie dans la ligne de filtres. */
  readonly draftFilters = computed(() => formModelToState(this._formService.model()));
  /** Filtres appliqués au tableau affiché. */
  private readonly _appliedFilters = computed(() =>
    conditionsToMapFilters(this._headerFacade.filterConditions()),
  );
  /**
   * Chaque filtre propose les valeurs portées par les sites du tableau affiché, plus
   * celles déjà cochées (un filtre devenu sans résultat reste décochable).
   */
  private readonly _options = computed(() =>
    buildSitesFilterOptions(
      this._headerFacade.selectedFilter() === 'not-located'
        ? this._store.notLocatedSites()
        : this._store.allSites(),
      this._store.energyTypesBySiteId(),
      this._store.typeEnergies(),
      this.draftFilters(),
    ),
  );

  readonly canRead = this._headerFacade.canRead;
  readonly form = this._formService.form;
  readonly usageOptions = computed(() => this._options().usageOptions);
  readonly energySelectOptions = computed(() => this._options().energySelectOptions);
  readonly communeOptions = computed(() => this._options().communeOptions);
  readonly niveauHpeOptions = computed(() => this._options().niveauHpeOptions);

  readonly resultsCount = this._headerFacade.displayedSitesCount;
  readonly hasActiveFilters = this._headerFacade.hasActiveFilters;
  readonly canSaveView = this._headerFacade.canCreateView;

  constructor() {
    this._formService.setFromState(this._appliedFilters());

    // Brouillon → tableau affiché (une surface invalide garde la surface appliquée)
    effect(() => {
      const draft = this.draftFilters();
      untracked(() => {
        const applied = this._appliedFilters();
        const next = this._isFormInvalid()
          ? { ...draft, surfaceMin: applied.surfaceMin, surfaceMax: applied.surfaceMax }
          : draft;
        if (!isEqual(next, applied)) {
          this._headerFacade.setFilterConditions(mapFiltersToConditions(next));
        }
      });
    });

    // Tableau affiché → brouillon
    effect(() => {
      const applied = this._appliedFilters();
      untracked(() => {
        const draft = this.draftFilters();
        if (this._isFormInvalid()) {
          // Surface invalide : on resynchronise seulement les filtres à cocher
          const appliedSelections = omit(applied, SURFACE_KEYS);
          if (!isEqual(omit(draft, SURFACE_KEYS), appliedSelections)) {
            this._formService.patch(appliedSelections);
          }
          return;
        }
        if (!isEqual(draft, applied)) {
          this._formService.setFromState(applied);
        }
      });
    });
  }

  patchDraftFilters(patch: Partial<SitesFiltersState>): void {
    this._formService.patch(patch);
  }

  /** « Tout effacer » : vide aussi une surface invalide, jamais appliquée au tableau. */
  clearFilters(): void {
    this._formService.reset();
    this._headerFacade.clearFilters();
  }

  saveView(): void {
    void this._headerFacade.saveView();
  }

  close(): void {
    this._headerFacade.closeFiltersBar();
  }

  private _isFormInvalid(): boolean {
    return this._formService.form().invalid();
  }
}
