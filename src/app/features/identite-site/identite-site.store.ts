import type { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import { computed, inject } from '@angular/core';
import { Batiment, NIVEAU_HPE_LABELS, NiveauHpe } from '@domains/batiment/batiment.model';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { Site, UpdateSiteValues } from '@domains/sites/sites.models';
import { AdresseBan } from '@domains/sites/site-creation.models';
import { BanId } from '@shared/types/adresse.types';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { AdresseDisplay } from '@domains/adresses/adresses.models';
import { takeFirstNLabels } from '@shared/tools/tools';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { uniqBy } from 'lodash';
import { sortByTypeEnergie } from '@domains/pdls/pdls.utils';
import { AdressesStore } from '@domains/adresses/adresses.store';
import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { getSelectedSiteWithPdlData } from '@domains/sites/sites.utils';
import { OpStore } from '@domains/op/op.store';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { groupPdlsByEnergie, partitionWaterMeters } from './identite-site-energies.utils';
import { SelectedSiteDisplay } from '../../domains/sites/selected-site-display.model';

interface IndentiteSiteState {
  maxItemsToShow: number;
  isEditMode: boolean;
}

const initialIdentiteSiteState: IndentiteSiteState = {
  maxItemsToShow: 3,
  isEditMode: false,
};

export const IdentiteSiteStore = signalStore(
  withState(initialIdentiteSiteState),
  withProps(() => ({
    _opStore: inject(OpStore),
    _authStore: inject(AuthenticationStore),
    _siteStore: inject(SiteStore),
    _pdlsStore: inject(PdlsStore),
    _batimentStore: inject(BatimentStore),
    _adressesStore: inject(AdressesStore),
  })),
  withComputed((store) => ({
    rawSelectedSite: computed(() => store._siteStore.selectedSite()),
    selectedSite: computed<SelectedSiteDisplay | null>(() => {
      return getSelectedSiteWithPdlData(
        store._siteStore.selectedSite(),
        store._pdlsStore.pdlListEntities() || [],
      );
    }),
    batiments: computed(() => {
      const selectedSiteId = store._siteStore.selectedSiteId();
      const batimentsEntityMap = store._batimentStore.batimentsEntityMap();
      if (selectedSiteId) {
        const batiments = batimentsEntityMap[selectedSiteId];
        if (batiments) {
          return batiments.batiments;
        }
        return [];
      }
      return [];
    }),
    sitePdls: computed(() => {
      const siteId = store._siteStore.selectedSiteId();
      if (!siteId) return [];
      return store._pdlsStore
        .pdlListEntities()
        .filter((pdl: PointDeLivraison) =>
          pdl.distribution.items.some((distribution) => distribution.siteId === siteId),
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
    canReadPdl: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.READ,
        opId,
      );
    }),
    canWritePdl: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.WRITE,
        opId,
      );
    }),
    canDelete: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.SITES_BATIMENTS,
        PERMISSION_ACTION.DELETE,
        opId,
      );
    }),
  })),
  withProps((store) => {
    const adressesApi = inject(AdressesApiService);
    return {
      _adresseSuggestions: AdressesUtils.adresseSuggestionsResource({
        enabled: () => Boolean(store.isEditMode() && store.rawSelectedSite()),
        references: () =>
          store
            .rawSelectedSite()
            ?.parcelles?.map((parcelle) => parcelle.referenceCadastrale),
        rnbIds: () =>
          store
            .batiments()
            .flatMap((batiment) => batiment.rnbs?.map((rnb) => rnb.rnbId) ?? []),
        fetchSuggestions: (query) => adressesApi.getAdresseSuggestions(query),
      }),
    };
  }),
  withComputed((store) => ({
    adresseOptions: computed(() =>
      AdressesUtils.toSuggestionOptions(store._adresseSuggestions.value()),
    ),
    adresseSuggestionsEmpty: computed(() =>
      AdressesUtils.isSuggestionsEmpty(store.isEditMode(), store._adresseSuggestions),
    ),
    parcellesRefs: computed(() => {
      const site = store.selectedSite();
      if (site?.parcelles?.length) {
        return site.parcelles.map(
          (p: { referenceCadastrale: string }) => p.referenceCadastrale,
        );
      }
      return [];
    }),
    surfaceManquanteCount: computed(
      () => store.batiments().filter((bat) => !bat?.surfacePlancher).length,
    ),
  })),
  withComputed((store) => ({
    siteName: computed(() => store._siteStore.selectedSite()?.nom),
    hpeCountsByNiveau: computed(() => {
      const counts: Record<NiveauHpe, number> = {
        non_renseigne: 0,
        non_atteint: 0,
        en_cours: 0,
        atteint: 0,
      };
      for (const bat of store.batiments()) {
        const niveau = bat.hpe?.niveauHpe ?? NiveauHpe.NonRenseigne;
        counts[niveau]++;
      }
      return counts;
    }),
    isVerified: computed(() => store.rawSelectedSite()?.estVerifie),
    isNotLocated: computed(() => store.rawSelectedSite()?.estNonLocalise ?? false),
    adresseDisplay: computed<AdresseDisplay | null>(() => {
      const site = store.rawSelectedSite();
      if (!site) return null;
      const adresseResolue = AdressesUtils.resolveAdresse(site);
      if (!adresseResolue) return null;
      return {
        texte: AdressesUtils.formatAdresseResolue(adresseResolue) ?? '',
        source: adresseResolue.source,
      };
    }),
  })),
  withComputed((store) => {
    const partitionedPdls = computed(() =>
      partitionWaterMeters(store.sitePdls(), store._pdlsStore.typeEnergiesValue() ?? []),
    );
    const siteEnergyPdls = computed(() => partitionedPdls().energyPdls);
    const siteWaterMeters = computed(() => partitionedPdls().waterMeters);

    return {
      siteEnergyPdls,
      siteWaterMeters,
      pdlsGroupedByEnergie: computed(() =>
        groupPdlsByEnergie(siteEnergyPdls(), store._pdlsStore.typeEnergiesValue() ?? []),
      ),
      waterMeterGroups: computed(() =>
        groupPdlsByEnergie(siteWaterMeters(), store._pdlsStore.typeEnergiesValue() ?? []),
      ),
    };
  }),
  withMethods((store) => ({
    getNiveauHpeTooltip(niveau: NiveauHpe): string {
      const label = NIVEAU_HPE_LABELS[niveau];
      const noms = store
        .batiments()
        .filter((b) => (b.hpe?.niveauHpe ?? NiveauHpe.NonRenseigne) === niveau)
        .map((b) => `${b.nom} (${label})`);
      return noms.join('<br/>');
    },
  })),
  withMethods((store) => ({
    getIconEnergyName: (
      typeEnergieCode: string,
    ): { name: string; iconName: IconEnergyName; code: string } | null => {
      const typeEnergies = store._pdlsStore.typeEnergiesValue();
      const foundEnergy = typeEnergies?.find(
        (typeEnergie) => typeEnergie.code === typeEnergieCode,
      );
      return foundEnergy
        ? {
            name: foundEnergy.label,
            iconName: foundEnergy.iconName,
            code: foundEnergy.code,
          }
        : null;
    },
  })),
  withMethods((store) => ({
    energiesLabel(selectedBatiment: Batiment): {
      name: string;
      iconName: IconEnergyName;
    }[] {
      const pdlListWithBatiment = store
        .sitePdls()
        .filter((pdl) =>
          pdl.distribution.items.some((distribution) =>
            distribution.batiments.some(
              (batiment) => batiment.batimentId === selectedBatiment.id,
            ),
          ),
        );

      // We want to display the energies from pdls that are distributed to the batiment, but we also want to add the energies from pdl that are associated to the site but with no batiment distribution
      const pdlsWithoutBatiment = store
        .sitePdls()
        .filter((pdl) =>
          pdl.distribution.items.some(
            (distribution) =>
              distribution.siteId === store._siteStore.selectedSiteId() &&
              distribution.batiments.length === 0,
          ),
        )
        .map((pdl) => store.getIconEnergyName(pdl.typeEnergie));

      if (pdlListWithBatiment.length > 0) {
        return uniqBy(
          pdlListWithBatiment
            .map((pdl) => store.getIconEnergyName(pdl.typeEnergie))
            .concat(pdlsWithoutBatiment)
            .filter(
              (icon): icon is { name: string; iconName: IconEnergyName; code: string } =>
                icon !== null,
            ),
          'code',
        ).sort((a, b) => sortByTypeEnergie(a.code, b.code));
      }
      return [];
    },
  })),
  withMethods((store) => ({
    remainingEnergiesTooltip(batiment: Batiment): string {
      const energies = store
        .energiesLabel(batiment)
        .map((e: { name: string; iconName: IconEnergyName }) => e.name);
      return takeFirstNLabels(energies, store.maxItemsToShow());
    },
  })),
  withMethods((store) => ({
    setSelectedSiteId: (siteId: string | undefined): void => {
      store._siteStore.setSelectedSiteId(siteId);
    },
    setIsEditMode: (isEditMode: boolean): void => {
      patchState(store, { isEditMode });
    },
    updateSite: (payload: UpdateSiteValues) => {
      return store._siteStore.update(payload);
    },
    getFullAdresse(cleInteropBan: BanId): AdresseBan | null {
      const fallback = store._siteStore.selectedSite()?.adressePrincipale ?? null;
      return store._adressesStore.getFullAdresse(cleInteropBan, fallback);
    },
    verifierSite: async (): Promise<MutationResult<Site> | undefined> => {
      const siteId = store._siteStore.selectedSiteId();
      if (siteId) {
        return store._siteStore.verifier(siteId);
      }
      return undefined;
    },
  })),
);
