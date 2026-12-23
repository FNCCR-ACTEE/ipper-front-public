import { Injectable, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import {
  EMPTY_SITES_FILTERS_FORM,
  SitesFiltersFormModel,
  SitesFiltersState,
} from './sites-filters.models';
import { sitesFiltersSchema } from './sites-filters.form.schema';
import { stateToFormModel } from './sites-filters.utils';

@Injectable()
export class SitesFiltersForm {
  public readonly model = signal<SitesFiltersFormModel>(EMPTY_SITES_FILTERS_FORM);

  public readonly form = form(this.model, sitesFiltersSchema);

  public setFromState(state: SitesFiltersState): void {
    this.model.set(stateToFormModel(state));
  }

  public patch(patch: Partial<SitesFiltersState>): void {
    const formPatch: Partial<SitesFiltersFormModel> = {};
    if ('energyTypes' in patch) formPatch.energyTypes = patch.energyTypes;
    if ('usages' in patch) formPatch.usages = patch.usages;
    if ('communes' in patch) formPatch.communes = patch.communes;
    if ('niveauxHpe' in patch) formPatch.niveauxHpe = patch.niveauxHpe;
    if ('surfaceMin' in patch) {
      formPatch.surfaceMin = patch.surfaceMin != null ? String(patch.surfaceMin) : '';
    }
    if ('surfaceMax' in patch) {
      formPatch.surfaceMax = patch.surfaceMax != null ? String(patch.surfaceMax) : '';
    }
    if ('constructionPeriod' in patch) {
      formPatch.constructionPeriod = patch.constructionPeriod ?? null;
    }
    this.model.update((current) => ({ ...current, ...formPatch }));
  }

  public reset(): void {
    this.model.set(EMPTY_SITES_FILTERS_FORM);
  }
}
