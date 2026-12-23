import { computed, inject, linkedSignal } from '@angular/core';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import {
  patchState,
  signalStore,
  withComputed,
  withLinkedState,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { ComboChartData } from '@shared/components/combo-chart/combo-chart.component';
import { GroupedBarChartSeries } from '@shared/components/grouped-bar-chart/grouped-bar-chart.component';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import {
  ConsommationAnnualResponse,
  ConsommationStatus,
} from '@domains/consommations-pdl/consommations-pdl-types';
import {
  comparePeriodsDesc,
  distributorLabel,
  missingPeriods,
  rollingPeriods,
} from '@domains/consommations-pdl/consommations-pdl.utils';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';
import { getUnitLabel } from '@shared/tools/units.utils';
import {
  axisUnitLabel,
  isKwhUnit,
  KWH_PCI,
  KWH_PCS,
  kwhEquivalenceTooltip,
} from '@shared/tools/kwh-equivalence.utils';
import {
  LivraisonAnnualResponse,
  LivraisonResponse,
} from '@domains/livraisons-pdl/livraisons-pdl-types';
import { OpStore } from '@domains/op/op.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import {
  AnnualRowsContext,
  ConsommationUtils,
} from '@shared/tools/consommation-pdl.utils';
import {
  LivraisonUtils,
  MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS,
} from '@shared/tools/livraison.utils';
import {
  availableMonthOptions,
  availableSourceOptions,
  availableYearOptions,
  matchesConsommationFilters,
} from './consommation-filters.utils';
import {
  ConsommationFilters,
  EMPTY_CONSOMMATION_FILTERS,
} from './model/consommation-filters.model';
import {
  ComparaisonMensuelleSeries,
  ConsommationMensuelleRow,
} from './model/consommation-pdl.types';
import {
  buildConsommationMensuelleRow,
  ConsommationRowContext,
} from './model/consommation-source.mapper';
import { ChartQuantityUnit } from './model/chart-quantity-unit';
import { energieFinaleKind } from './model/energie-finale';

interface ConsommationPdlState {
  visibleConsommationYears: number[];
  visibleLivraisonYears: number[];
}

export const ConsommationPdlStore = signalStore(
  withProps(() => ({
    _consommationStore: inject(PdlConsommationStore),
    _livraisonStore: inject(PdlLivraisonsStore),
    _waterStore: inject(ConsommationsEauStore),
    _pdlStore: inject(PdlsStore),
    _authStore: inject(AuthenticationStore),
    _opStore: inject(OpStore),
  })),
  withLinkedState(({ _pdlStore }) => ({
    consommationFilters: linkedSignal<string | undefined, ConsommationFilters>({
      source: () => _pdlStore.selectedPdl()?.id,
      computation: () => EMPTY_CONSOMMATION_FILTERS,
    }),
    chartUnit: linkedSignal<string | undefined, ChartQuantityUnit>({
      source: () => _pdlStore.selectedPdl()?.id,
      computation: () => 'native',
    }),
  })),
  withState((): ConsommationPdlState => {
    const currentYear = new Date().getFullYear();
    return {
      visibleConsommationYears:
        ConsommationUtils.getDefaultVisibleComparaisonYears(currentYear),
      visibleLivraisonYears: LivraisonUtils.getDefaultVisibleMensuelleYears(currentYear),
    };
  }),
  withComputed((store) => ({
    unitPdl: computed(() => getUnitLabel(store._pdlStore.selectedPdl()?.unit)),
    connectedDistributor: computed(
      () => store._pdlStore.selectedPdl()?.distributeur ?? null,
    ),
    visibleYears: computed(() =>
      store._pdlStore.isLivraisonHistory()
        ? store.visibleLivraisonYears()
        : store.visibleConsommationYears(),
    ),
    canWrite: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.WRITE,
        store._opStore.selectedOpId(),
      ),
    ),
    canDelete: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.DELETE,
        store._opStore.selectedOpId(),
      ),
    ),
  })),
  withComputed((store) => ({
    isLivraison: store._pdlStore.isLivraisonHistory,
    isWaterMeter: store._pdlStore.isSelectedPdlWaterMeter,
    waterEntriesCount: computed(
      () =>
        (store._waterStore.historyValue()?.items ?? []).filter(
          (item) => item.volume !== null,
        ).length,
    ),
    isMonthlyViewAvailable: computed(() => !store._pdlStore.isLivraisonHistory()),
    isConnectedDistributor: computed(() => store.connectedDistributor() !== null),
    connectedDistributorLabel: computed(() => {
      const distributor = store.connectedDistributor();
      return distributor ? distributorLabel(distributor) : '';
    }),
  })),
  withComputed((store) => ({
    consommationRows: computed<
      ActeeDataTableDataConfiguration<ConsommationMensuelleRow>[]
    >(() => {
      const items = store._consommationStore.consommationsValue()?.items;
      if (!Array.isArray(items)) {
        return [];
      }
      const pdl = store._pdlStore.selectedPdl();
      const kind = store.isLivraison()
        ? 'none'
        : energieFinaleKind(pdl?.typeEnergie, pdl?.unit);
      const context: ConsommationRowContext = {
        unit: kind === 'gaz' ? KWH_PCS : store.unitPdl(),
        isConnectedDistributor: store.isConnectedDistributor(),
        connectedDistributorLabel: store.connectedDistributorLabel(),
        canWrite: store.canWrite(),
        canDelete: store.canDelete(),
        displayFinalEnergy: kind === 'reseau',
        showEnergieFinale: kind === 'gaz',
      };

      const rows: ActeeDataTableDataConfiguration<ConsommationMensuelleRow>[] = items.map(
        (item) => ({
          id: item.id,
          data: buildConsommationMensuelleRow({ kind: 'consommation', item }, context),
        }),
      );

      if (context.isConnectedDistributor) {
        for (const period of missingPeriods(items, rollingPeriods())) {
          rows.push({
            id: `en-attente-${period.annee}-${period.mois}`,
            data: buildConsommationMensuelleRow({ kind: 'enAttente', period }, context),
          });
        }
      }

      return rows.sort((a, b) => comparePeriodsDesc(a.data, b.data));
    }),
    livraisonRows: computed<ActeeDataTableDataConfiguration<LivraisonResponse>[]>(() => {
      const items = store._livraisonStore.livraisonsValue()?.items;
      if (!Array.isArray(items)) {
        return [];
      }
      return [...items]
        .sort(
          (a, b) =>
            new Date(b.dateLivraison).getTime() - new Date(a.dateLivraison).getTime(),
        )
        .map((item) => ({ id: item.id, data: item }));
    }),
    annualLivraisons: computed<LivraisonAnnualResponse[]>(
      () => store._livraisonStore.annualLivraisonsValue()?.items ?? [],
    ),
    annualConsommations: computed<ConsommationAnnualResponse[]>(
      () => store._consommationStore.annualConsommationsValue()?.items ?? [],
    ),
    energieLabel: computed(() => {
      const pdl = store._pdlStore.selectedPdl();
      if (!pdl) {
        return '';
      }
      const typeEnergies = store._pdlStore.typeEnergieEntities() ?? [];
      return typeEnergies.find((type) => type.code === pdl.typeEnergie)?.label ?? '';
    }),
  })),
  withComputed((store) => ({
    /**
     * Facteur du référentiel pour l'unité saisie du PDL.
     * `null` : absent (conversion impossible). `undefined` : référentiel pas prêt.
     */
    conversionCoefficient: computed((): number | null | undefined => {
      const pdl = store._pdlStore.selectedPdl();
      if (!pdl?.typeEnergie || !pdl.unit) {
        return null;
      }
      return store._pdlStore.conversionFactor()(pdl.typeEnergie, pdl.unit);
    }),
    energieFinaleKind: computed(() => {
      if (store.isLivraison()) {
        return 'none' as const;
      }
      const pdl = store._pdlStore.selectedPdl();
      return energieFinaleKind(pdl?.typeEnergie, pdl?.unit);
    }),
    canSwitchChartUnit: computed(() => {
      const pdl = store._pdlStore.selectedPdl();
      if (!pdl) {
        return false;
      }
      if (store.isLivraison()) {
        return !isKwhUnit(pdl.unit);
      }
      return energieFinaleKind(pdl.typeEnergie, pdl.unit) === 'gaz';
    }),
  })),
  withComputed((store) => ({
    displaysKwh: computed(
      () =>
        store.isLivraison() &&
        store.canSwitchChartUnit() &&
        store.chartUnit() === 'kwh' &&
        typeof store.conversionCoefficient() === 'number',
    ),
    displaysFinalEnergy: computed(() => {
      const kind = store.energieFinaleKind();
      if (kind === 'reseau') {
        return true;
      }
      return kind === 'gaz' && store.chartUnit() === 'kwh';
    }),
    equivalenceTooltip: computed((): string | null => {
      const pdl = store._pdlStore.selectedPdl();
      if (!pdl) {
        return null;
      }
      const kind = store.energieFinaleKind();
      if (kind === 'gaz' || kind === 'reseau') {
        const facteurs = (store._consommationStore.consommationsValue()?.items ?? []).map(
          (item) => item.facteurKwh,
        );
        const fromRows = facteurs.find(
          (facteur): facteur is number => typeof facteur === 'number' && facteur !== 1,
        );
        if (typeof fromRows !== 'number') {
          return null;
        }
        return kwhEquivalenceTooltip(
          pdl.typeEnergie,
          pdl.unit,
          fromRows,
          store.energieLabel(),
        );
      }
      const coefficient = store.conversionCoefficient();
      if (!store.canSwitchChartUnit() || typeof coefficient !== 'number') {
        return null;
      }
      return kwhEquivalenceTooltip(
        pdl.typeEnergie,
        pdl.unit,
        coefficient,
        store.energieLabel(),
      );
    }),
    chartSeriesUnit: computed(() => {
      if (store.energieFinaleKind() === 'gaz') {
        return store.chartUnit() === 'kwh' ? KWH_PCI : KWH_PCS;
      }
      return store.isLivraison() &&
        store.canSwitchChartUnit() &&
        store.chartUnit() === 'kwh' &&
        typeof store.conversionCoefficient() === 'number'
        ? 'kWh'
        : store.unitPdl();
    }),
  })),
  withComputed((store) => ({
    filteredConsommationRows: computed(() => {
      const filters = store.consommationFilters();
      return store
        .consommationRows()
        .filter((row) => matchesConsommationFilters(row.data, filters));
    }),
    availableConsommationYears: computed(() =>
      availableYearOptions(
        store.consommationRows().map((row) => row.data),
        store.consommationFilters(),
      ),
    ),
    availableConsommationMonths: computed(() =>
      availableMonthOptions(
        store.consommationRows().map((row) => row.data),
        store.consommationFilters(),
      ),
    ),
    availableConsommationSources: computed(() =>
      availableSourceOptions(
        store.consommationRows().map((row) => row.data),
        store.consommationFilters(),
        store.connectedDistributorLabel(),
      ),
    ),
    consommationYearFilter: store.consommationFilters.annees,
    consommationMonthFilter: store.consommationFilters.mois,
    consommationSourceFilter: store.consommationFilters.statuts,
  })),
  withComputed((store) => ({
    comparaisonTitle: computed(() => {
      if (store.energieFinaleKind() === 'gaz') {
        return 'Comparaison de la consommation annuelle de gaz en';
      }
      if (!store.isLivraison()) {
        return ConsommationUtils.buildComparaisonTitle(
          store.energieLabel(),
          store.unitPdl(),
        );
      }
      const title = LivraisonUtils.buildEvolutionTitle(store.energieLabel());
      return store.canSwitchChartUnit() ? title : `${title} ${store.unitPdl()}`;
    }),
    comparaisonMensuelleTitle: computed(() => {
      if (store.energieFinaleKind() === 'gaz') {
        return 'Comparaison de la consommation mensuelle de gaz en';
      }
      return store.isLivraison()
        ? LivraisonUtils.buildComparaisonMensuelleTitle(
            store.energieLabel(),
            store.unitPdl(),
          )
        : ConsommationUtils.buildComparaisonMensuelleTitle(store.energieLabel());
    }),
    comparaisonYAxisLabel: computed(() => {
      if (store.energieFinaleKind() === 'gaz') {
        return `Consommation en ${store.chartSeriesUnit()}`;
      }
      if (!store.isLivraison()) {
        return `Consommation en ${store.unitPdl()}`;
      }
      const unit = store.displaysKwh()
        ? 'kWh'
        : axisUnitLabel(store._pdlStore.selectedPdl()?.unit);
      return `Volumes livrés en ${unit}`;
    }),
    comparaisonMensuelleYAxisLabel: computed(() => {
      if (store.energieFinaleKind() === 'gaz') {
        return `Consommation en ${store.chartSeriesUnit()}`;
      }
      return store.isLivraison()
        ? `Quantités livrées en ${store.unitPdl()}`
        : `Consommation en ${store.unitPdl()}`;
    }),
    comparaisonMensuelleContext: computed((): AnnualRowsContext => {
      const now = new Date();
      return {
        currentYear: now.getFullYear(),
        currentMonth: now.getMonth() + 1,
      };
    }),
    resultCount: computed(() =>
      store.isLivraison()
        ? store.livraisonRows().length
        : store.filteredConsommationRows().length,
    ),
    totalCount: computed(() => {
      if (store.isWaterMeter()) {
        return store.waterEntriesCount();
      }
      return store.isLivraison()
        ? store.livraisonRows().length
        : store.consommationRows().length;
    }),
    isLoading: computed(() => {
      if (store.isWaterMeter()) {
        return store._waterStore.historyIsLoading();
      }
      return store.isLivraison()
        ? store._livraisonStore.livraisonsIsLoading()
        : store._consommationStore.consommationsIsLoading();
    }),
    emptyMessage: computed(() =>
      store.isLivraison()
        ? 'Aucun historique de livraison'
        : 'Aucun historique de consommation',
    ),
    cardTitle: computed(() =>
      store.isLivraison() ? 'Historique des livraisons' : 'Historique des consommations',
    ),
    annualConsommationsIsLoading: store._consommationStore.annualConsommationsIsLoading,
    annualLivraisonsIsLoading: store._livraisonStore.annualLivraisonsIsLoading,
  })),
  withComputed((store) => ({
    annualChartData: computed<ComboChartData[]>(() => {
      const bars = store.isLivraison()
        ? LivraisonUtils.toAnnualChartData(store.annualLivraisons())
        : ConsommationUtils.toAnnualChartData(store.annualConsommations());
      const coefficient = store.conversionCoefficient();
      if (store.displaysKwh() && typeof coefficient === 'number') {
        return bars.map((bar) => ({
          ...bar,
          barSerie: bar.barSerie === null ? null : bar.barSerie * coefficient,
        }));
      }
      if (!store.displaysFinalEnergy()) {
        return bars;
      }
      return bars.map((bar) => {
        const item = store
          .annualConsommations()
          .find((entry) => String(entry.annee) === bar.category);
        return {
          ...bar,
          barSerie: typeof item?.quantiteKwh === 'number' ? item.quantiteKwh : 0,
        };
      });
    }),
    annualChartCategoryAlerts: computed(() =>
      store.isLivraison()
        ? []
        : ConsommationUtils.toAnnualChartCategoryAlerts(store.annualConsommations()),
    ),
    annualChartCategoryConflicts: computed(() =>
      store.isLivraison()
        ? []
        : ConsommationUtils.toAnnualChartCategoryConflicts(store.annualConsommations()),
    ),
    annualChartCategoryEmpties: computed(() =>
      store.isLivraison()
        ? LivraisonUtils.toAnnualChartCategoryEmpties(store.annualLivraisons())
        : [],
    ),
    comparaisonMensuelleCategories: computed(() =>
      ConsommationUtils.getComparaisonMensuelleCategories(),
    ),
    comparaisonMensuelleSeries: computed((): ComparaisonMensuelleSeries[] => {
      if (store.isLivraison()) {
        return LivraisonUtils.buildComparaisonMensuelleSeries(
          store._livraisonStore.livraisonsValue()?.items ?? [],
          store.comparaisonMensuelleContext(),
        );
      }
      return ConsommationUtils.buildComparaisonMensuelleSeries(
        store._consommationStore.consommationsValue()?.items ?? [],
        store.comparaisonMensuelleContext(),
      );
    }),
    comparaisonMensuelleFinaleSeries: computed((): ComparaisonMensuelleSeries[] => {
      if (store.energieFinaleKind() === 'none') {
        return [];
      }
      return ConsommationUtils.buildComparaisonMensuelleSeries(
        store._consommationStore.consommationsValue()?.items ?? [],
        store.comparaisonMensuelleContext(),
        (item) => item.quantiteKwh ?? null,
      );
    }),
    defaultVisibleComparaisonYears: computed(() => {
      const currentYear = store.comparaisonMensuelleContext().currentYear;
      return store.isLivraison()
        ? LivraisonUtils.getDefaultVisibleMensuelleYears(currentYear)
        : ConsommationUtils.getDefaultVisibleComparaisonYears(currentYear);
    }),
  })),
  withComputed((store) => ({
    comparaisonMensuelleAvailableYears: computed(() =>
      store.comparaisonMensuelleSeries().map((entry) => entry.year),
    ),
    comparaisonMensuelleChartSeries: computed(() =>
      ConsommationUtils.toComparaisonMensuelleLineChartSeries(
        store.displaysFinalEnergy()
          ? store.comparaisonMensuelleFinaleSeries()
          : store.comparaisonMensuelleSeries(),
        store.visibleYears(),
      ),
    ),
    comparaisonMensuelleGroupedBarSeries: computed((): GroupedBarChartSeries[] =>
      LivraisonUtils.toComparaisonMensuelleGroupedBarSeries(
        store.comparaisonMensuelleSeries(),
        store.visibleYears(),
      ),
    ),
    canResetYears: computed(() =>
      store.isLivraison()
        ? !LivraisonUtils.isSameYearSelection(
            store.visibleYears(),
            store.defaultVisibleComparaisonYears(),
          )
        : true,
    ),
    hasVisibleComparaisonYears: computed(() => store.visibleYears().length > 0),
    hasEmptyHistory: computed(() => !store.isLoading() && store.totalCount() === 0),
    hasNoAnnualConsommations: computed(
      () =>
        !store.annualConsommationsIsLoading() && store.annualConsommations().length === 0,
    ),
    hasNoAnnualLivraisons: computed(
      () => !store.annualLivraisonsIsLoading() && store.annualLivraisons().length === 0,
    ),
  })),
  withMethods((store) => ({
    formatAnnualChartTooltip: (params: unknown): string => {
      if (store.energieFinaleKind() === 'gaz') {
        const showingPci = store.chartUnit() === 'kwh';
        return ConsommationUtils.formatAnnualChartTooltip(
          params,
          store.annualConsommations(),
          store.chartSeriesUnit(),
          undefined,
          (item) => {
            const native = `${ConsommationUtils.formatConsommation(item.quantite)} ${KWH_PCS}`;
            if (typeof item.quantiteKwh !== 'number') {
              return showingPci ? native : null;
            }
            const finale = `${ConsommationUtils.formatConsommation(item.quantiteKwh)} ${KWH_PCI}`;
            return showingPci ? native : finale;
          },
        );
      }
      if (!store.isLivraison()) {
        return ConsommationUtils.formatAnnualChartTooltip(
          params,
          store.annualConsommations(),
          store.chartSeriesUnit(),
        );
      }
      const coefficient = store.conversionCoefficient();
      const displayKwh = store.displaysKwh();
      const canConvert = store.canSwitchChartUnit() && typeof coefficient === 'number';
      return LivraisonUtils.formatAnnualChartTooltip(
        params,
        store.annualLivraisons(),
        displayKwh ? 'kWh' : store.unitPdl(),
        canConvert
          ? (item) =>
              displayKwh
                ? `${LivraisonUtils.formatVolume(item.quantite)} ${store.unitPdl()}`
                : `${LivraisonUtils.formatVolume(item.quantite * coefficient)} kWh`
          : undefined,
      );
    },
    setChartUnit: (unit: ChartQuantityUnit): void => {
      if (
        unit === 'kwh' &&
        store.isLivraison() &&
        typeof store.conversionCoefficient() !== 'number'
      ) {
        return;
      }
      patchState(store, { chartUnit: unit });
    },
    formatComparaisonMensuelleTooltip: (params: unknown): string => {
      if (store.isLivraison()) {
        return LivraisonUtils.formatComparaisonMensuelleTooltip(
          params,
          store.unitPdl(),
          store.comparaisonMensuelleContext(),
          store.visibleYears(),
        );
      }
      const showingPci =
        store.energieFinaleKind() === 'gaz' && store.chartUnit() === 'kwh';
      const otherSeries =
        store.energieFinaleKind() === 'gaz'
          ? showingPci
            ? store.comparaisonMensuelleSeries()
            : store.comparaisonMensuelleFinaleSeries()
          : [];
      const otherUnit = showingPci ? KWH_PCS : KWH_PCI;
      return ConsommationUtils.formatComparaisonMensuelleTooltip(
        params,
        store.chartSeriesUnit(),
        store.comparaisonMensuelleContext(),
        store.visibleYears(),
        ConsommationUtils.formatConsommation,
        store.energieFinaleKind() === 'gaz'
          ? (year, monthIndex) => {
              const value = otherSeries.find((entry) => entry.year === year)?.values[
                monthIndex
              ];
              if (value == null) {
                return null;
              }
              return `${ConsommationUtils.formatConsommation(value)} ${otherUnit}`;
            }
          : undefined,
      );
    },
    isYearVisible: (year: number): boolean => store.visibleYears().includes(year),
    isYearToggleBlocked: (year: number): boolean =>
      store.isLivraison() &&
      !store.visibleYears().includes(year) &&
      store.visibleYears().length >= MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS,
    toggleYear: (year: number): void => {
      const isLivraison = store.isLivraison();
      const years = store.visibleYears();
      const nextYears = years.includes(year)
        ? years.filter((entry) => entry !== year)
        : [...years, year].sort((a, b) => a - b);

      if (years.includes(year)) {
        if (!isLivraison && years.length === 1) {
          return;
        }
      } else if (isLivraison && years.length >= MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS) {
        return;
      }

      if (isLivraison) {
        patchState(store, { visibleLivraisonYears: nextYears });
      } else {
        patchState(store, { visibleConsommationYears: nextYears });
      }
    },
    resetYears: (): void => {
      const defaults = store.defaultVisibleComparaisonYears();
      if (store.isLivraison()) {
        patchState(store, { visibleLivraisonYears: defaults });
      } else {
        patchState(store, { visibleConsommationYears: defaults });
      }
    },
    setConsommationYearFilter: (annees: number[]): void => {
      patchState(store, {
        consommationFilters: { ...store.consommationFilters(), annees },
      });
    },
    setConsommationMonthFilter: (mois: number[]): void => {
      patchState(store, {
        consommationFilters: { ...store.consommationFilters(), mois },
      });
    },
    setConsommationSourceFilter: (statuts: ConsommationStatus[]): void => {
      patchState(store, {
        consommationFilters: { ...store.consommationFilters(), statuts },
      });
    },
    resetConsommationFilters: (): void => {
      patchState(store, { consommationFilters: EMPTY_CONSOMMATION_FILTERS });
    },
  })),
);
