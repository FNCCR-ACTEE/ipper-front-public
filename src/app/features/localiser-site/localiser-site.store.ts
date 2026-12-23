import { computed, effect, inject, untracked } from '@angular/core';
import { SiteStore } from '@domains/sites/sites.store';
import { siteEvents } from '@domains/sites/sites.events';
import { Dispatcher } from '@ngrx/signals/events';
import {
  patchState,
  signalStore,
  type,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { addEntity, entityConfig, withEntities } from '@ngrx/signals/entities';
import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { Site } from '@domains/sites/sites.models';
import { Parcelle } from '@domains/sites/site-creation.models';
import { adresseFieldsFromSelection } from '@features/identite-site/models/identite-site-form.model';
import { LocaliserSiteFormModel } from './localiser-site.form';
import { AdresseSearchService } from './adresse-search.service';

interface LocaliserSiteState {
  expandedSiteId: string | null;
  selectedSiteId: string | null;
  justValidatedSiteId: string | null;
  selectedParcelle: Parcelle | null;
}

const initialState: LocaliserSiteState = {
  expandedSiteId: null,
  selectedSiteId: null,
  justValidatedSiteId: null,
  selectedParcelle: null,
};

const validatedSiteList = entityConfig({
  entity: type<Site>(),
  collection: 'validatedSiteList',
});

export const LocaliserSiteStore = signalStore(
  withState(initialState),
  withEntities(validatedSiteList),
  withProps(() => ({
    _siteStore: inject(SiteStore),
    _adresseSearchService: inject(AdresseSearchService),
    _dispatcher: inject(Dispatcher),
  })),
  withComputed((store) => ({
    isInitialLoading: computed(
      () => store._siteStore.isLoading() && store._siteStore.entities().length === 0,
    ),
    nonLocatedSiteLength: computed(() => store._siteStore.sitesNotLocated().length),
    localizedSites: computed(() => store.validatedSiteListEntities()),
    selectedLocalizedEmprise: computed(() => {
      const id = store.selectedSiteId();
      if (id === null) return null;
      return store.validatedSiteListEntityMap()[id]?.emprise ?? null;
    }),
    nonLocatedSiteList: computed(() =>
      [...store._siteStore.sitesNotLocated()].sort((a, b) => a.nom.localeCompare(b.nom)),
    ),
    siteList: computed(() => {
      const notLocatedSites = [...store._siteStore.sitesNotLocated()].sort((a, b) =>
        a.nom.localeCompare(b.nom),
      );

      return [
        ...notLocatedSites,
        ...store.validatedSiteListEntities().sort((a, b) => a.nom.localeCompare(b.nom)),
      ];
    }),
    mapCenter: computed(() => store._adresseSearchService.geocodeCoords()),
  })),
  withMethods((store) => ({
    setSelectedParcelle: (selectedParcelle: Parcelle | null): void => {
      patchState(store, { selectedParcelle });
    },
    expandSite: (siteId: string): void => {
      const isSwitchingSite = store.expandedSiteId() !== siteId;
      patchState(store, {
        expandedSiteId: siteId,
        justValidatedSiteId: null,
      });
      if (isSwitchingSite && store.selectedSiteId() !== siteId) {
        patchState(store, { selectedSiteId: null });
      }
    },
    collapseSite: (): void => {
      patchState(store, {
        expandedSiteId: null,
        justValidatedSiteId: null,
      });
    },
    startPointingSite: (siteId: string): void => {
      patchState(store, {
        expandedSiteId: siteId,
        selectedSiteId: siteId,
        justValidatedSiteId: null,
      });
    },
    selectSite: (siteId: string | null): void => {
      if (siteId !== null) {
        patchState(store, {
          expandedSiteId: siteId,
          selectedSiteId: siteId,
          justValidatedSiteId: null,
        });
        return;
      }
      patchState(store, {
        expandedSiteId: null,
        selectedSiteId: null,
      });
    },
    saveLocalisation: async (
      localisation: LocaliserSiteFormModel,
    ): Promise<MutationResult<Site>> => {
      const adresse = adresseFieldsFromSelection(localisation.adressePrincipale);
      const result = await store._siteStore.update({
        id: localisation.id,
        parcelles: localisation.parcelles,
        emprise: localisation.emprise,
        adressePrincipale: adresse.adressePrincipale,
        adresseManuelle: adresse.adresseManuelle,
      });
      if (result.status === 'success') {
        patchState(store, addEntity(result.value, validatedSiteList), {
          justValidatedSiteId: result.value.id,
        });
        store._dispatcher.dispatch(siteEvents.localised());
      }
      return result;
    },
    clearJustValidated: (): void => {
      patchState(store, { justValidatedSiteId: null });
    },
  })),
  withHooks((store) => ({
    onInit: () => {
      effect(() => {
        const sites = store._siteStore.sitesNotLocated();
        const selectedSiteId = store.selectedSiteId();

        if (untracked(() => store.justValidatedSiteId()) !== null) return;

        let query: string | null = null;

        if (selectedSiteId !== null) {
          const selectedSite = sites.find((s) => s.id === selectedSiteId);
          if (!selectedSite) return;
          query = store._adresseSearchService.buildSearchQuery(selectedSite);
        } else {
          for (const site of sites) {
            const q = store._adresseSearchService.buildSearchQuery(site);
            if (q?.trim()) {
              query = q;
              break;
            }
          }
        }

        store._adresseSearchService.setGeocodeQuery(query);
      });
    },
  })),
);
