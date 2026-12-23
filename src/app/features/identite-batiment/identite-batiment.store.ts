import { computed, inject, linkedSignal } from '@angular/core';
import orderBy from 'lodash/orderBy';
import uniqBy from 'lodash/uniqBy';
import { BatimentStore } from '@domains/batiment/batiment.store';
import {
  Batiment,
  BatimentHpeData,
  NiveauHpe,
  UpdateBatimentValues,
} from '@domains/batiment/batiment.model';
import { AdresseBan } from '@domains/sites/site-creation.models';
import { BanId } from '@shared/types/adresse.types';
import { SiteStore } from '@domains/sites/sites.store';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { AdressesStore } from '@domains/adresses/adresses.store';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { AdresseDisplay } from '@domains/adresses/adresses.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';

interface IdentiteBatimentStoreState {
  batimentEditOpen: boolean;
  selectedBatimentId: string | null;
  maxBuildingsToShow: number;
  adresseSuggestionsEnabled: boolean;
}

const initialIdentiteBatimentState: IdentiteBatimentStoreState = {
  batimentEditOpen: false,
  selectedBatimentId: null,
  maxBuildingsToShow: 2,
  adresseSuggestionsEnabled: false,
};

const HPE_NON_RENSEIGNE: BatimentHpeData = { niveauHpe: NiveauHpe.NonRenseigne };

export const IdentiteBatimentStore = signalStore(
  withState(initialIdentiteBatimentState),
  withProps(() => ({
    _opStore: inject(OpStore),
    _authStore: inject(AuthenticationStore),
    _siteStore: inject(SiteStore),
    _batimentStore: inject(BatimentStore),
    _adresseStore: inject(AdressesStore),
  })),
  withComputed((store) => ({
    batiments: computed(() => {
      const siteId = store._siteStore.selectedSiteId();
      if (!siteId) return null;
      const entity = store._batimentStore.batimentsEntityMap()[siteId];
      return entity ?? null;
    }),
    batimentsList: computed(() => {
      const siteId = store._siteStore.selectedSiteId();
      const bats = siteId
        ? (store._batimentStore.batimentsEntityMap()[siteId] ?? null)
        : null;
      if (!bats) return [];

      return orderBy(
        [...uniqBy(bats.batiments, 'id')],
        [(bat: Batiment) => (bat.nom || '').toLowerCase(), (bat: Batiment) => bat.id],
        ['asc', 'asc'],
      );
    }),
    canWrite: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.SITES_BATIMENTS,
        PERMISSION_ACTION.WRITE,
        opId,
      );
    }),
  })),
  withComputed((store) => ({
    selectedBatiment: computed(() => {
      const bats = store.batiments();
      const selectedBatimentId = store._batimentStore.selectedBatimentId();
      if (!bats || !selectedBatimentId) return undefined;
      const batiment = bats.batiments.find((feat) => feat.id === selectedBatimentId);
      if (!batiment) return undefined;
      return batiment;
    }),
  })),
  withProps((store) => ({
    hpeDataSelectedBatiment: linkedSignal<BatimentHpeData>(
      () => store.selectedBatiment()?.hpe ?? HPE_NON_RENSEIGNE,
    ),
  })),
  withComputed((store) => ({
    hpeEnCoursData: computed(() => {
      const data = store.hpeDataSelectedBatiment();
      return data.niveauHpe === NiveauHpe.EnCours ? data : undefined;
    }),
    hpeAtteintData: computed(() => {
      const data = store.hpeDataSelectedBatiment();
      return data.niveauHpe === NiveauHpe.Atteint ? data : undefined;
    }),
  })),
  withProps((store) => {
    const adressesApi = inject(AdressesApiService);
    return {
      _adresseSuggestions: AdressesUtils.adresseSuggestionsResource({
        enabled: () =>
          Boolean(store.adresseSuggestionsEnabled() && store.selectedBatiment()),
        references: () =>
          store._siteStore
            .selectedSite()
            ?.parcelles?.map((parcelle) => parcelle.referenceCadastrale),
        rnbIds: () => store.selectedBatiment()?.rnbs?.map((rnb) => rnb.rnbId) ?? [],
        fetchSuggestions: (query) => adressesApi.getAdresseSuggestions(query),
      }),
    };
  }),
  withComputed((store) => ({
    adresseDisplay: computed<AdresseDisplay | null>(() => {
      const batiment = store.selectedBatiment();
      if (!batiment) return null;
      const adresseResolue = AdressesUtils.resolveAdresse(batiment);
      if (!adresseResolue) return null;
      return {
        texte: AdressesUtils.formatAdresseResolue(adresseResolue) ?? '',
        source: adresseResolue.source,
      };
    }),
    adresseOptions: computed(() =>
      AdressesUtils.toSuggestionOptions(store._adresseSuggestions.value()),
    ),
    adresseSuggestionsEmpty: computed(() =>
      AdressesUtils.isSuggestionsEmpty(
        Boolean(store.adresseSuggestionsEnabled() && store.selectedBatiment()),
        store._adresseSuggestions,
      ),
    ),
  })),
  withMethods((store) => ({
    setBatimentEditOpen: (open: boolean): void => {
      patchState(store, { batimentEditOpen: open });
    },
    setAdresseSuggestionsEnabled: (enabled: boolean): void => {
      patchState(store, { adresseSuggestionsEnabled: enabled });
    },
  })),
  withMethods((store) => ({
    openBatimentEdit: (): void => {
      store.setBatimentEditOpen(true);
    },
    closeBatimentEdit: (): void => {
      store.setBatimentEditOpen(false);
    },
  })),
  withMethods((store) => ({
    update: async (payload: Partial<UpdateBatimentValues> & { id: string }) => {
      return store._batimentStore.update(payload);
    },
    getFullAdresse(cleInteropBan: BanId): AdresseBan | null {
      const fallback = store.selectedBatiment()?.adressePrincipale ?? null;
      return store._adresseStore.getFullAdresse(cleInteropBan, fallback);
    },
  })),
  withMethods((store) => ({
    async setBatimentHpeData(data: BatimentHpeData): Promise<void> {
      const batimentId = store._batimentStore.selectedBatimentId();
      if (!batimentId) return;
      await store._batimentStore.update({ hpe: data, id: batimentId });
      store.hpeDataSelectedBatiment.set(data);
    },
  })),
);
