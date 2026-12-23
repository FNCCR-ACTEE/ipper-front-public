import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { SiteStore } from '@domains/sites/sites.store';
import { Tools } from '@shared/tools/tools';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { PdlSelectSite } from './models/pdl-select-site.models';

interface PdlSelectSiteState {
  searchQuery: string;
  scrollToSelected: boolean;
}

const initialState: PdlSelectSiteState = {
  searchQuery: '',
  scrollToSelected: true,
};

export const PdlSelectSiteStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _siteStore: inject(SiteStore),
  })),
  withComputed((store) => {
    const allSites = computed<PdlSelectSite[]>(() =>
      store._siteStore
        .entities()
        .filter((site) => !!site.nom)
        .map((site) => ({
          id: site.id,
          nom: site.nom,
          commune: AdressesUtils.formatCommune(site.adressePrincipale),
          adresse: AdressesUtils.formatAdresse(site.adressePrincipale),
          usagePrincipal: site.usagePrincipal,
          surfacePlancher: site.surfaceTotale,
          consommationFinaleMoyenne: 0,
          pdlIdentifiers: site.pdls?.map((pdl) => pdl.pdlIdentifier) ?? [],
        })),
    );

    const filteredSites = computed<PdlSelectSite[]>(() => {
      const query = Tools.normalizeString(store.searchQuery()).toLowerCase();
      const sitesList = allSites();

      if (!query) {
        return sitesList;
      }

      return sitesList.filter((site) => {
        const searchable = [
          site.nom,
          site.commune,
          site.adresse,
          site.usagePrincipal,
          ...site.pdlIdentifiers,
        ]
          .filter((value): value is string => value !== null && value !== undefined)
          .map((value) => Tools.normalizeString(value))
          .join(' ')
          .toLowerCase();
        return searchable.includes(query);
      });
    });

    return {
      isSitesLoading: store._siteStore.isLoading,
      allSites,
      filteredSites,
      resultsCount: computed(() => filteredSites().length),
    };
  }),
  withMethods((store) => ({
    setSearchQuery(query: string): void {
      patchState(store, { searchQuery: query ?? '' });
    },
    toggleScrollToSelected(): void {
      patchState(store, (state) => ({ scrollToSelected: !state.scrollToSelected }));
    },
  })),
);
