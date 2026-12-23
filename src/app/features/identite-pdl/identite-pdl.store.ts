import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { computed, inject, LOCALE_ID } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';
import { PdlPayload, PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import {
  getPdlTypeEnergieInfo,
  isEclairagePublic,
  isOrphanPdl,
} from '@domains/pdls/pdls.utils';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';
import { Site } from '@domains/sites/sites.models';
import { SiteStore } from '@domains/sites/sites.store';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { Tools } from '@shared/tools/tools';
import { PdlKpisViewModel } from './models/pdl-kpis.model';
import { buildPdlKpis } from './pdl-kpis.mapper';
import { buildWaterMeterKpis } from './water-meter-kpis.mapper';

interface InitialPdlDetailsState {
  isEditPdlInEditing: boolean;
  detailOpened: boolean;
  hoveredSiteId: string | null;
  selectedSiteId: string | null;
}

const initialPdlDetailsState: InitialPdlDetailsState = {
  isEditPdlInEditing: false,
  detailOpened: false,
  hoveredSiteId: null,
  selectedSiteId: null,
};

export const PdlDetailsStore = signalStore(
  withProps(() => ({
    _pdlStore: inject(PdlsStore),
    _siteStore: inject(SiteStore),
    _opStore: inject(OpStore),
    _consommationStore: inject(PdlConsommationStore),
    _livraisonStore: inject(PdlLivraisonsStore),
    _waterStore: inject(ConsommationsEauStore),
    _authStore: inject(AuthenticationStore),
    _locale: inject(LOCALE_ID),
  })),
  withState(initialPdlDetailsState),
  withComputed((store) => ({
    selectedPdl: computed(() => {
      const selectedPdlId = store._pdlStore.selectedPdlId();
      const pdlsMap = store._pdlStore.pdlListEntityMap();
      if (selectedPdlId) {
        return pdlsMap[selectedPdlId];
      }
      return null;
    }),
  })),
  withComputed((store) => ({
    canDelete: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.DELETE,
        store._opStore.selectedOpId(),
      ),
    ),
    canWrite: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.WRITE,
        store._opStore.selectedOpId(),
      ),
    ),
    isWaterMeter: store._pdlStore.isSelectedPdlWaterMeter,
    isCommunicant: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl?.estCommunicant;
    }),
    selectedPdlEnergyInfo: computed(() => {
      const selectedPdl = store.selectedPdl();
      const energyList = store._pdlStore.typeEnergieEntities();
      if (selectedPdl) {
        return getPdlTypeEnergieInfo(selectedPdl, energyList);
      }
      return null;
    }),
    selectedPdlName: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl?.pdlIdentifier;
    }),
    selectedPdlSiteNameList: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl?.distribution.items.map((distribution) => distribution.siteName);
    }),
    isOrphan: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl ? isOrphanPdl(selectedPdl) : false;
    }),
    isEclairagePublic: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl ? isEclairagePublic(selectedPdl) : false;
    }),
    armoireName: computed(() => store.selectedPdl()?.armoire?.nom ?? null),
    armoireAdresse: computed(() => {
      const adresse = store.selectedPdl()?.armoire?.adressePrincipale ?? null;
      return adresse ? AdressesUtils.formatAdresse(adresse) : null;
    }),
    canEditRattachement: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.WRITE,
        store._opStore.selectedOpId(),
      ),
    ),
    sitesRepartition: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl?.distribution.items
        .map((distribution) => {
          const site = store._siteStore.entityMap()[distribution.siteId] as Site;
          const isPerSite = distribution.percentage !== null;
          const totalPercentage = isPerSite
            ? distribution.percentage
            : Tools.roundToTwoDigits(
                distribution.batiments.reduce((r, c) => (r += c.percentage || 0), 0),
              );
          if (site) {
            return {
              batiments: distribution.batiments,
              isPerSite,
              siteName: site.nom,
              siteId: site.id,
              siteUsage: site.usagePrincipal || null,
              totalPercentage: totalPercentage,
              hpe: site.niveauHpe,
              surfacePlancher: site.surfaceTotale,
            };
          }
          return null;
        })
        .filter((repartition) => repartition !== null);
    }),
  })),
  withComputed((store) => ({
    canAddConsommation: computed(() => !store.isWaterMeter() || store.canWrite()),
    isRepartitionPerSite: computed(() => {
      return store.sitesRepartition()?.some((repartition) => repartition.isPerSite);
    }),
    remainingPercentage: computed(() => {
      const sitesRepartition = store.sitesRepartition();
      if (!sitesRepartition) {
        return undefined;
      }
      return Math.max(
        0,
        Tools.roundToTwoDigits(
          sitesRepartition.reduce((r, c) => (r -= c.totalPercentage || 0), 100),
        ),
      );
    }),
    totalPercentage: computed(() => {
      const sitesRepartition = store.sitesRepartition();
      if (!sitesRepartition) {
        return undefined;
      }
      return Tools.roundPercentageTotal(
        sitesRepartition.reduce((r, c) => (r += c.totalPercentage || 0), 0),
      );
    }),
  })),
  withComputed((store) => {
    const pdlHistoryType = store._pdlStore.selectedPdlHistoryType;
    const isLivraisonHistory = store._pdlStore.isLivraisonHistory;

    const isWaterMeter = store._pdlStore.isSelectedPdlWaterMeter;

    const kpisIsLoading = computed(() => {
      if (isWaterMeter()) {
        return store._waterStore.kpiIsLoading();
      }
      return isLivraisonHistory()
        ? store._livraisonStore.livraisonsKpiIsLoading()
        : store._consommationStore.consommationsKpiIsLoading();
    });

    return {
      pdlHistoryType,
      isLivraisonHistory,
      kpisIsLoading,
      kpis: computed((): PdlKpisViewModel => {
        const pdl = store.selectedPdl();
        const year = new Date().getFullYear();

        if (!pdl) {
          return {
            cards: [],
            isLoading: false,
            currentYear: year,
            hasError: false,
            equivalenceUnavailable: false,
          };
        }

        const isLoading = kpisIsLoading();

        if (isWaterMeter()) {
          const waterKpi = store._waterStore.kpiValue();
          const hasWaterError = !!store._waterStore.kpiError();
          if (hasWaterError || !waterKpi) {
            return {
              cards: [],
              isLoading: hasWaterError ? false : isLoading,
              currentYear: year,
              hasError: hasWaterError,
              equivalenceUnavailable: false,
            };
          }
          return buildWaterMeterKpis(waterKpi, store._locale, year);
        }

        const hasError = isLivraisonHistory()
          ? !!store._livraisonStore.livraisonsKpiError()
          : !!store._consommationStore.consommationsKpiError();

        if (hasError) {
          return {
            cards: [],
            isLoading: false,
            currentYear: year,
            hasError: true,
            equivalenceUnavailable: false,
          };
        }

        const response = isLivraisonHistory()
          ? store._livraisonStore.livraisonsKpiValue()
          : store._consommationStore.consommationsKpiValue();

        if (!response) {
          return {
            cards: [],
            isLoading,
            currentYear: year,
            hasError: false,
            equivalenceUnavailable: false,
          };
        }

        return buildPdlKpis(
          response,
          {
            isLivraisonHistory: isLivraisonHistory(),
            typeEnergie: pdl.typeEnergie,
            energieLabel: store.selectedPdlEnergyInfo()?.label ?? '',
            coefficient: store._pdlStore.conversionFactor()(pdl.typeEnergie, pdl.unit),
            referentialUnavailable: store._pdlStore.conversionFactorsError() != null,
          },
          store._locale,
        );
      }),
    };
  }),
  withMethods((store) => ({
    hoverSite: (siteId: string | null): void =>
      patchState(store, { hoveredSiteId: siteId }),
    toggleRepartition: (siteId: string | null): void => {
      const selectedSite = store.selectedSiteId();
      patchState(store, { selectedSiteId: selectedSite !== siteId ? siteId : null });
    },
    enterEditMode: (): void => {
      patchState(store, { isEditPdlInEditing: true });
    },
    leaveEditMode: (): void => {
      patchState(store, { isEditPdlInEditing: false });
    },
    openDetails: (): void => {
      patchState(store, { detailOpened: true });
    },
    closeDetails: (): void => {
      patchState(store, { detailOpened: false });
    },
    setSelectedPdl: (pdlId: string | null): void => {
      store._pdlStore.setSelectedPdl(pdlId);
    },
    updatePdl: (payload: PdlPayload): Promise<MutationResult<PointDeLivraison>> => {
      return store._pdlStore.update({
        ...payload,
        id: store._pdlStore.selectedPdlId() || '',
        opId: store._opStore.selectedOpId() || '',
      });
    },
  })),
);
