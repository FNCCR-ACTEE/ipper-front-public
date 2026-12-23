import { inject } from '@angular/core';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { enrichDistributionWithBatimentsFromStore } from '@domains/pdls/form/pdl-distribution.utils';
import { SiteFormDistribution } from '@domains/pdls/form/pdl-form.model';
import { signalStore, withMethods, withProps } from '@ngrx/signals';

export const EditPdlRepartitionStore = signalStore(
  withProps(() => ({
    _batimentStore: inject(BatimentStore),
  })),
  withMethods((store) => ({
    loadBatimentsForSites: (siteIds: string[]) =>
      store._batimentStore.loadBatimentsForSites(siteIds),
    enrichDistributionWithBatiments: (items: SiteFormDistribution[]) =>
      enrichDistributionWithBatimentsFromStore(
        items,
        store._batimentStore.batimentsEntityMap(),
      ),
  })),
);
