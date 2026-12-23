import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { ConsommationsSiteStore } from '@domains/consommations-site/consommations-site.store';
import { OpStore } from '@domains/op/op.store';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { ChartQuantityUnit } from '@features/consommation-pdl/model/chart-quantity-unit';
import {
  PERIOD_VIEW,
  PeriodView,
} from '@shared/components/period-switch/period-switch.model';
import { ConsommationUtils } from '@shared/tools/consommation-pdl.utils';
import {
  LivraisonUtils,
  MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS,
} from '@shared/tools/livraison.utils';
import {
  buildConsommationSiteTabs,
  ConsommationSiteTab,
  hasPartialSiteAllocation,
  resolveSiteChartEmptyState,
  siteAffectationRate,
  sumProratedWaterAnnual,
} from './consommation-site.utils';

interface ConsommationSiteState {
  selectedTabId: string | null;
  selectedPdlId: string | null;
  customVisibleYears: number[] | null;
  selectedChartView: PeriodView;
  chartUnit: ChartQuantityUnit;
}

const initialState: ConsommationSiteState = {
  selectedTabId: null,
  selectedPdlId: null,
  customVisibleYears: null,
  selectedChartView: PERIOD_VIEW.ANNUELLE,
  chartUnit: 'native',
};

function defaultVisibleYears(tab: ConsommationSiteTab | null): number[] {
  const currentYear = new Date().getFullYear();
  return tab?.isLivraison
    ? LivraisonUtils.getDefaultVisibleMensuelleYears(currentYear)
    : ConsommationUtils.getDefaultVisibleComparaisonYears(currentYear);
}

export const ConsommationSiteStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _siteStore: inject(SiteStore),
    _pdlsStore: inject(PdlsStore),
    _authStore: inject(AuthenticationStore),
    _opStore: inject(OpStore),
    _consommationsSiteStore: inject(ConsommationsSiteStore),
  })),
  withComputed((store) => {
    const selectedSiteId = computed(() => store._siteStore.selectedSiteId());
    const sitePdls = computed(() => {
      const siteId = selectedSiteId();
      if (!siteId) {
        return [];
      }
      return store._pdlsStore
        .pdlListEntities()
        .filter((pdl: PointDeLivraison) =>
          pdl.distribution.items.some((distribution) => distribution.siteId === siteId),
        );
    });
    const tabs = computed(() =>
      buildConsommationSiteTabs(sitePdls(), store._pdlsStore.typeEnergieEntities() ?? []),
    );
    const activeTab = computed(() => {
      const availableTabs = tabs();
      return (
        availableTabs.find((tab) => tab.id === store.selectedTabId()) ??
        availableTabs[0] ??
        null
      );
    });

    return {
      selectedSiteId,
      siteName: computed(() => store._siteStore.selectedSite()?.nom ?? ''),
      pdlsLoading: computed(() => store._pdlsStore.pdlListIsLoading()),
      canReadPdl: computed(() =>
        store._authStore.hasPermissions(
          PERMISSION_MODULE.ENERGIES_PDL,
          PERMISSION_ACTION.READ,
          store._opStore.selectedOpId(),
        ),
      ),
      sitePdls,
      tabs,
      activeTab,
      siteConsommations: computed(
        () => store._consommationsSiteStore.siteConsommationsValue()?.items ?? [],
      ),
      siteWaterConsommations: computed(
        () => store._consommationsSiteStore.siteWaterConsommationsValue()?.items ?? [],
      ),
    };
  }),
  withComputed((store) => {
    const displayedPdls = computed(() => {
      const tab = store.activeTab();
      if (!tab) {
        return [];
      }
      if (tab.pdls.length <= 1) {
        return tab.pdls;
      }
      const selectedPdlId = store.selectedPdlId();
      if (!selectedPdlId) {
        return tab.pdls;
      }
      const selected = tab.pdls.find((pdl) => pdl.id === selectedPdlId);
      return selected ? [selected] : tab.pdls;
    });
    return {
      displayedPdls,
      isOverview: computed(() => displayedPdls().length > 1),
      showPdlMenu: computed(() => (store.activeTab()?.pdls.length ?? 0) > 1),
      showAllocatedShare: computed(() => {
        const siteId = store.selectedSiteId();
        const tab = store.activeTab();
        if (!siteId || !tab) {
          return false;
        }
        return hasPartialSiteAllocation(
          tab.pdls.map((pdl) => siteAffectationRate(pdl, siteId)),
        );
      }),
      visibleYears: computed(
        () => store.customVisibleYears() ?? defaultVisibleYears(store.activeTab()),
      ),
    };
  }),
  withComputed((store) => {
    const isWaterTab = computed(() => !!store.activeTab()?.isWater);
    const waterAnnualVolumes = computed(() => {
      if (!isWaterTab()) {
        return [];
      }
      const items = store.siteWaterConsommations();
      return sumProratedWaterAnnual(
        store
          .displayedPdls()
          .map((pdl) => items.find((item) => item.pdlId === pdl.id)?.annees ?? []),
      );
    });
    const hasEnteredData = computed(() => {
      if (isWaterTab()) {
        return waterAnnualVolumes().some((item) => item.volume !== null);
      }
      const displayedIds = new Set(store.displayedPdls().map((pdl) => pdl.id));
      return store
        .siteConsommations()
        .some((item) => displayedIds.has(item.pdlId) && item.mensuelles.length > 0);
    });

    return {
      isWaterTab,
      waterAnnualVolumes,
      chartLoading: computed(() =>
        isWaterTab()
          ? store._consommationsSiteStore.siteWaterConsommationsIsLoading()
          : store._consommationsSiteStore.siteConsommationsIsLoading(),
      ),
      chartLoadFailed: computed(() =>
        isWaterTab()
          ? !!store._consommationsSiteStore.siteWaterConsommationsError()
          : !!store._consommationsSiteStore.siteConsommationsError(),
      ),
      chartEmptyState: computed(() =>
        resolveSiteChartEmptyState(store.activeTab(), hasEnteredData()),
      ),
      isMonthlyViewAvailable: computed(
        () => !store.activeTab()?.isLivraison && !isWaterTab(),
      ),
    };
  }),
  withComputed((store) => ({
    chartView: computed(() =>
      store.isMonthlyViewAvailable() ? store.selectedChartView() : PERIOD_VIEW.ANNUELLE,
    ),
    canResetYears: computed(() => {
      const tab = store.activeTab();
      if (!tab?.isLivraison) {
        return true;
      }
      return !LivraisonUtils.isSameYearSelection(
        store.visibleYears(),
        defaultVisibleYears(tab),
      );
    }),
  })),
  withMethods((store) => ({
    selectTab: (tabId: string): void => {
      patchState(store, {
        selectedTabId: tabId,
        selectedPdlId: null,
        customVisibleYears: null,
        chartUnit: 'native',
      });
    },
    setChartUnit: (unit: ChartQuantityUnit): void => {
      patchState(store, { chartUnit: unit });
    },
    selectChartView: (view: PeriodView): void => {
      patchState(store, { selectedChartView: view });
    },
    selectPdl: (pdlId: string | null): void => {
      patchState(store, { selectedPdlId: pdlId, chartUnit: 'native' });
    },
    isYearVisible: (year: number): boolean => store.visibleYears().includes(year),
    isYearToggleBlocked: (year: number): boolean =>
      !!store.activeTab()?.isLivraison &&
      !store.visibleYears().includes(year) &&
      store.visibleYears().length >= MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS,
    toggleYear: (year: number): void => {
      const years = store.visibleYears();
      const isLivraison = !!store.activeTab()?.isLivraison;
      if (years.includes(year)) {
        if (!isLivraison && years.length === 1) {
          return;
        }
        patchState(store, {
          customVisibleYears: years.filter((entry) => entry !== year),
        });
        return;
      }
      if (isLivraison && years.length >= MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS) {
        return;
      }
      patchState(store, {
        customVisibleYears: [...years, year].sort((left, right) => left - right),
      });
    },
    resetYears: (): void => {
      patchState(store, { customVisibleYears: null });
    },
  })),
);
