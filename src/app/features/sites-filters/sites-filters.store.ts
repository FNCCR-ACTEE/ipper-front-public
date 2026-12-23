import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { computed, inject } from '@angular/core';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { buildSitesFilterEnrichment } from './sites-filters.utils';

/**
 * ViewModel en lecture seule de la ligne de filtres : sites de chacun des deux
 * périmètres de la page Sites et données nécessaires aux options des filtres. Le choix
 * du périmètre, les options et la synchronisation avec le tableau sont orchestrés par
 * `SitesFiltersFacade`.
 */
export const SitesFiltersStore = signalStore(
  withProps(() => ({
    _siteStore: inject(SiteStore),
    _pdlsStore: inject(PdlsStore),
  })),
  withComputed((store) => ({
    /** « Tous mes sites » et les vues : tous les sites de l'organisme. */
    allSites: store._siteStore.entities,
    /** « Sites non localisés ». */
    notLocatedSites: store._siteStore.sitesNotLocated,
    energyTypesBySiteId: computed(
      () =>
        buildSitesFilterEnrichment(store._pdlsStore.pdlListEntities())
          .energyTypesBySiteId,
    ),
    typeEnergies: computed(() => store._pdlsStore.typeEnergieEntities() ?? []),
  })),
);
