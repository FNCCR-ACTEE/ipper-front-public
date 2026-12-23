import { computed, inject } from '@angular/core';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { SiteStore } from '@domains/sites/sites.store';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { batimentShapes, siteShapes } from '@domains/sites/sites.utils';

export const SiteDetailsNavigationStore = signalStore(
  withProps(() => ({
    _siteStore: inject(SiteStore),
    _batimentStore: inject(BatimentStore),
  })),
  withComputed((store) => ({
    selectedSite: store._siteStore.selectedSite,
    batimentShapes: computed(() =>
      batimentShapes(
        store._siteStore.selectedSiteId(),
        store._batimentStore.batimentsEntityMap(),
        (_, index) => ({ label: String(index + 1) }),
      ),
    ),
    siteShapes: computed(() => {
      const selectedBatimentId = store._batimentStore.selectedBatimentId();
      return siteShapes(store._siteStore.selectedSite(), selectedBatimentId);
    }),
    isSiteShown: computed(() => {
      return store._batimentStore.selectedBatimentId() === null;
    }),
    selectedBatimentId: store._batimentStore.selectedBatimentId,
    batiments: computed(() => {
      const selectedSiteId = store._siteStore.selectedSiteId();
      if (selectedSiteId) {
        const batiments = store._batimentStore.batimentsEntityMap()[selectedSiteId];
        if (batiments) {
          return batiments.batiments;
        }
        return [];
      }
      return [];
    }),
  })),
  withComputed((store) => ({
    batimentListId: computed(() => {
      const batiments = store.batiments();
      return batiments.map((b) => b.id);
    }),
    rnbList: computed(() => {
      const selectedBatimentId = store._batimentStore.selectedBatimentId();
      const batiments = store.batiments();
      const result = batiments.map((batiment, index) => ({
        occurence: index + 1,
        id: batiment.id,
        rnbs: batiment.rnbs.map((rnb) => rnb.rnbId),
      }));
      if (!selectedBatimentId) {
        return result;
      }
      return result.filter((batiment) => batiment.id === selectedBatimentId);
    }),
    isNotLocated: computed(() => store.selectedSite()?.estNonLocalise ?? false),
    hasRnbAssocies: computed(() =>
      store.batiments().some((b) => (b.rnbs?.length ?? 0) > 0),
    ),
    // Why: vérifie la présence effective des bâtiments pour le site courant — plus
    // défensif que BatimentStore.isLoading() au changement de site sélectionné.
    isRnbDataReady: computed(() => {
      const selectedSiteId = store._siteStore.selectedSiteId();
      if (!selectedSiteId || !store.selectedSite()) {
        return false;
      }
      return !!store._batimentStore.batimentsEntityMap()[selectedSiteId];
    }),
  })),
  withComputed((store) => ({
    show3DMap: computed(() => !store.isNotLocated() && store.hasRnbAssocies()),
  })),
);
