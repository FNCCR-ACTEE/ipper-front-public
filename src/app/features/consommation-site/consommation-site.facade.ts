import { computed, inject, Injectable, Injector } from '@angular/core';
import { ConsommationAnnualResponse } from '@domains/consommations-pdl/consommations-pdl-types';
import {
  isConsommationSiteAnnuelleHorsReseau,
  isConsommationSiteAnnuelleReseau,
  type ConsommationSiteItem,
} from '@domains/consommations-site/consommations-site.model';
import { LivraisonAnnualResponse } from '@domains/livraisons-pdl/livraisons-pdl-types';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { getPdlTypeEnergieInfo } from '@domains/pdls/pdls.utils';
import { ChartQuantityUnit } from '@features/consommation-pdl/model/chart-quantity-unit';
import { ComboChartData } from '@shared/components/combo-chart/combo-chart.component';
import { GroupedBarChartSeries } from '@shared/components/grouped-bar-chart/grouped-bar-chart.component';
import { LineChartSeries } from '@shared/components/line-chart/line-chart.component';
import { PopoverService } from '@shared/components/popover/popover.service';
import {
  AnnualRowsContext,
  ConsommationUtils,
} from '@shared/tools/consommation-pdl.utils';
import { LivraisonUtils } from '@shared/tools/livraison.utils';
import { PERIOD_VIEW } from '@shared/components/period-switch/period-switch.model';
import { ConsommationSiteStore } from './consommation-site.store';
import {
  buildSiteChartTitlePrefix,
  buildSiteMonthlySeries,
  formatWaterAnnualChartTooltip,
  isSitePdlExcludedFromKwh,
  resolveSiteEnergyChart,
  resolveUnitLabel,
  scaleSiteMonthlySeries,
  siteKwhExclusionMessage,
  siteQuantityFactor,
  sumMonthlySeries,
  sumProratedConsommationAnnual,
  sumProratedLivraisonAnnual,
  toWaterAnnualChartCategoryEmpties,
  toWaterAnnualChartData,
  type ConsommationSiteTab,
  type SiteEnergyChart,
} from './consommation-site.utils';
import { ConsommationSitePdlMenuComponent } from './ui/consommation-site-pdl-menu/consommation-site-pdl-menu.component';

@Injectable()
export class ConsommationSiteFacade {
  private readonly _store = inject(ConsommationSiteStore);
  private readonly _pdlsStore = inject(PdlsStore);
  private readonly _popover = inject(PopoverService);
  private readonly _injector = inject(Injector);

  public readonly siteName = this._store.siteName;
  public readonly tabs = this._store.tabs;
  public readonly activeTab = this._store.activeTab;
  public readonly displayedPdls = this._store.displayedPdls;
  public readonly isOverview = this._store.isOverview;
  public readonly showPdlMenu = this._store.showPdlMenu;
  public readonly selectedPdlId = this._store.selectedPdlId;
  public readonly showAllocatedShare = this._store.showAllocatedShare;
  public readonly chartView = this._store.chartView;
  public readonly isMonthlyViewAvailable = this._store.isMonthlyViewAvailable;
  public readonly pdlsLoading = this._store.pdlsLoading;
  public readonly canReadPdl = this._store.canReadPdl;
  public readonly isWaterTab = this._store.isWaterTab;
  public readonly visibleYears = this._store.visibleYears;
  public readonly canResetYears = this._store.canResetYears;
  public readonly isYearVisible = this._store.isYearVisible;
  public readonly isYearToggleBlocked = this._store.isYearToggleBlocked;
  public readonly selectTab = this._store.selectTab;
  public readonly selectPdl = this._store.selectPdl;
  public readonly selectChartView = this._store.selectChartView;
  public readonly toggleYear = this._store.toggleYear;
  public readonly resetYears = this._store.resetYears;

  public readonly chartEmptyState = this._store.chartEmptyState;
  public readonly chartLoadFailed = this._store.chartLoadFailed;

  public readonly consumptionLoading = computed(
    () => this.pdlsLoading() || this._store.chartLoading(),
  );

  public readonly contributorTitle = computed(() => {
    const tab = this.activeTab();
    const count = this.displayedPdls().length;
    if (!tab || count === 0) {
      return '';
    }
    const noun = count > 1 ? 'contributeurs' : 'contributeur';
    return `PDL ${noun} : ${tab.energyLabel} (${count})`;
  });

  private readonly _context = computed((): AnnualRowsContext => {
    const now = new Date();
    return { currentYear: now.getFullYear(), currentMonth: now.getMonth() + 1 };
  });

  private readonly _siteItems = this._store.siteConsommations;

  private readonly _monthlySeries = computed(() => {
    const tab = this.activeTab();
    if (!tab) {
      return [];
    }
    const currentYear = this._context().currentYear;
    return this.displayedPdls().map((pdl) =>
      buildSiteMonthlySeries(this._itemFor(pdl.id)?.mensuelles ?? [], currentYear),
    );
  });

  public readonly chartMode = computed((): SiteEnergyChart => {
    const tab = this.activeTab();
    const pdls = this.displayedPdls();
    const units = [...new Set(pdls.map((pdl) => pdl.unit))];
    const unit = units.length === 1 ? units[0] : null;
    const typeEnergie = pdls[0] ? this.typeEnergieFor(pdls[0]) : undefined;
    return resolveSiteEnergyChart({
      typeEnergie: tab?.typeEnergie ?? '',
      energyLabel: tab?.energyLabel ?? '',
      isLivraison: !!tab?.isLivraison,
      units,
      selected: this._store.chartUnit(),
      coefficient: unit
        ? this._pdlsStore.conversionFactor()(tab?.typeEnergie ?? '', unit)
        : undefined,
      nativeUnitLabel: unit ? resolveUnitLabel(typeEnergie, unit) : '',
    });
  });

  private readonly _nativeMonthlySeries = computed(() =>
    sumMonthlySeries(this._monthlySeries()),
  );

  public readonly chartMonthlySeries = computed(() => {
    const kind = this.chartMode().kind;
    if (kind === 'native') {
      return this._nativeMonthlySeries();
    }
    return sumMonthlySeries(
      this.displayedPdls().map((pdl, index) =>
        scaleSiteMonthlySeries(this._monthlySeries()[index] ?? [], this._pdlFactor(pdl)),
      ),
    );
  });

  public readonly chartSeries = computed((): LineChartSeries[] =>
    ConsommationUtils.toComparaisonMensuelleLineChartSeries(
      this.chartMonthlySeries(),
      this.visibleYears(),
    ),
  );

  public readonly groupedBarSeries = computed((): GroupedBarChartSeries[] =>
    LivraisonUtils.toComparaisonMensuelleGroupedBarSeries(
      this.chartMonthlySeries(),
      this.visibleYears(),
    ),
  );

  public readonly availableYears = computed(() =>
    this.chartMonthlySeries().map((entry) => entry.year),
  );

  public readonly categories = computed(() =>
    ConsommationUtils.getComparaisonMensuelleCategories(),
  );

  public readonly unitLabel = computed(() => this.chartMode().unitLabel);

  public readonly yAxisLabel = computed(() => {
    const tab = this.activeTab();
    const unit = this.chartMode().unitLabel;
    if (!tab || !unit) {
      return '';
    }
    if (!tab.isLivraison) {
      return `Consommation en ${unit}`;
    }
    return this.chartView() === PERIOD_VIEW.MENSUELLE
      ? `Quantités livrées en ${unit}`
      : `Livraison en ${unit}`;
  });

  public readonly chartTitlePrefix = computed(() => {
    const tab = this.activeTab();
    if (!tab) {
      return '';
    }
    return buildSiteChartTitlePrefix(
      tab.energyLabel,
      this.chartView() === PERIOD_VIEW.MENSUELLE,
    );
  });

  public readonly showChartUnitSwitch = computed(() => this.chartMode().showSwitch);

  public readonly chartUnit = computed((): ChartQuantityUnit =>
    this.chartMode().kind === 'converted' ? 'kwh' : 'native',
  );

  public readonly chartUnitOptions = computed(() => this.chartMode().options);

  public readonly equivalenceTooltip = computed(() => this.chartMode().tooltip);

  public readonly kwhExclusionMessage = computed(() => {
    const kind = this.chartMode().kind;
    const coefficientFor = this._pdlsStore.conversionFactor();
    const excluded = this.displayedPdls().filter((pdl) =>
      isSitePdlExcludedFromKwh(pdl, coefficientFor(pdl.typeEnergie, pdl.unit), kind),
    ).length;
    return siteKwhExclusionMessage(excluded);
  });

  public setChartUnit(unit: ChartQuantityUnit): void {
    if (unit === 'kwh' && !this.chartMode().canSelectKwh) {
      return;
    }
    this._store.setChartUnit(unit);
  }

  public readonly annualConsommations = this._annualConsommations;

  public readonly annualLivraisons = this._annualLivraisons;

  public readonly annualChartData = computed((): ComboChartData[] => {
    const tab = this.activeTab();
    if (!tab) {
      return [];
    }
    if (tab.isWater) {
      return toWaterAnnualChartData(this._store.waterAnnualVolumes());
    }
    return tab.isLivraison
      ? LivraisonUtils.toAnnualChartData(this.annualLivraisons())
      : ConsommationUtils.toAnnualChartData(this.annualConsommations());
  });

  public readonly annualChartCategoryAlerts = computed(() =>
    this.activeTab()?.isLivraison
      ? []
      : ConsommationUtils.toAnnualChartCategoryAlerts(this.annualConsommations()),
  );

  public readonly annualChartCategoryConflicts = computed(() =>
    this.activeTab()?.isLivraison
      ? []
      : ConsommationUtils.toAnnualChartCategoryConflicts(this.annualConsommations()),
  );

  public readonly annualChartCategoryEmpties = computed(() => {
    if (this.isWaterTab()) {
      return toWaterAnnualChartCategoryEmpties(this._store.waterAnnualVolumes());
    }
    return this.activeTab()?.isLivraison
      ? LivraisonUtils.toAnnualChartCategoryEmpties(this.annualLivraisons())
      : [];
  });

  public readonly hasVisibleYears = computed(() => this.visibleYears().length > 0);

  public readonly tabLabel = (tab: ConsommationSiteTab): string =>
    `${tab.label} (${tab.pdls.length})`;

  public readonly onTabClick = (
    tab: ConsommationSiteTab,
    origin: HTMLButtonElement,
  ): void => {
    const isActive = this.activeTab()?.id === tab.id;

    if (tab.pdls.length <= 1 || !isActive) {
      if (!isActive) {
        this.selectTab(tab.id);
      }
      this._popover.close();
      return;
    }

    if (this._popover.openedTarget() === origin) {
      this._popover.close();
      return;
    }

    this._popover.open({
      component: ConsommationSitePdlMenuComponent,
      target: origin,
      targetBoundingRect: origin.getBoundingClientRect(),
      position: 'bottom',
      injector: this._injector,
      data: { tab },
      onEmit: (pdlId: unknown) => {
        const selectedPdlId = typeof pdlId === 'string' ? pdlId : null;
        if (this.activeTab()?.id !== tab.id) {
          this.selectTab(tab.id);
        }
        this.selectPdl(selectedPdlId);
        this._popover.close();
      },
    });
  };

  public typeEnergieFor(pdl: PointDeLivraison): TypeEnergie | undefined {
    return getPdlTypeEnergieInfo(pdl, this._pdlsStore.typeEnergieEntities() ?? []);
  }

  public readonly formatMensuelleTooltip = (params: unknown): string => {
    const tab = this.activeTab();
    if (!tab) {
      return '';
    }
    const unit = this.chartMode().unitLabel;
    const alternate = (year: number, monthIndex: number): string | null =>
      this._monthlyAlternate(year, monthIndex);
    if (tab.isLivraison) {
      return LivraisonUtils.formatComparaisonMensuelleTooltip(
        params,
        unit,
        this._context(),
        this.visibleYears(),
        alternate,
      );
    }
    return ConsommationUtils.formatComparaisonMensuelleTooltip(
      params,
      unit,
      this._context(),
      this.visibleYears(),
      ConsommationUtils.formatConsommation,
      alternate,
    );
  };

  public readonly formatAnnualTooltip = (params: unknown): string => {
    const tab = this.activeTab();
    if (!tab) {
      return '';
    }
    const unit = this.chartMode().unitLabel;
    if (tab.isWater) {
      return formatWaterAnnualChartTooltip(
        params,
        this._store.waterAnnualVolumes(),
        unit,
      );
    }
    if (tab.isLivraison) {
      return LivraisonUtils.formatAnnualChartTooltip(
        params,
        this.annualLivraisons(),
        unit,
        (item) => this._annualAlternate(item.annee, LivraisonUtils.formatVolume),
      );
    }
    return ConsommationUtils.formatAnnualChartTooltip(
      params,
      this.annualConsommations(),
      unit,
      this._context().currentMonth,
      (item) => this._annualAlternate(item.annee, ConsommationUtils.formatConsommation),
    );
  };

  private _itemFor(pdlId: string): ConsommationSiteItem | undefined {
    return this._siteItems().find((item) => item.pdlId === pdlId);
  }

  private _pdlFactor(pdl: PointDeLivraison): number {
    return siteQuantityFactor(
      pdl,
      this._pdlsStore.conversionFactor()(pdl.typeEnergie, pdl.unit),
      this.chartMode().kind,
    );
  }

  private _annualAlternate(
    year: number,
    format: (value: number) => string,
  ): string | null {
    const mode = this.chartMode();
    if (!mode.canSelectKwh) {
      return null;
    }
    const native = (
      this.activeTab()?.isLivraison
        ? this._annualLivraisons(false)
        : this._annualConsommations(false)
    ).find((item) => item.annee === year)?.quantite;
    if (native == null || typeof mode.coefficient !== 'number') {
      return null;
    }
    if (mode.kind === 'converted') {
      return `${format(native)} ${mode.nativeUnitLabel}`;
    }
    return `${format(native * mode.coefficient)} ${mode.convertedUnitLabel}`;
  }

  private _monthlyAlternate(year: number, monthIndex: number): string | null {
    const mode = this.chartMode();
    if (!mode.canSelectKwh || typeof mode.coefficient !== 'number') {
      return null;
    }
    const native = this._nativeMonthlySeries().find((entry) => entry.year === year)
      ?.values[monthIndex];
    if (native == null) {
      return null;
    }
    const format = this.activeTab()?.isLivraison
      ? LivraisonUtils.formatVolume
      : ConsommationUtils.formatConsommation;
    if (mode.kind === 'converted') {
      return `${format(native)} ${mode.nativeUnitLabel}`;
    }
    return `${format(native * mode.coefficient)} ${mode.convertedUnitLabel}`;
  }

  private _annualConsommations(scale = true): ConsommationAnnualResponse[] {
    if (this.activeTab()?.isLivraison) {
      return [];
    }
    const groups = this.displayedPdls().map((pdl) => {
      const factor = scale ? this._pdlFactor(pdl) : 1;
      return (this._itemFor(pdl.id)?.annuelles ?? [])
        .filter(isConsommationSiteAnnuelleReseau)
        .map((item) => ({
          annee: item.annee,
          quantite: item.quantite * factor,
          statut: item.statut,
          moisManquants: item.moisManquants,
          moisEnConflit: item.moisEnConflit,
        }));
    });
    return sumProratedConsommationAnnual(groups);
  }

  private _annualLivraisons(scale = true): LivraisonAnnualResponse[] {
    if (!this.activeTab()?.isLivraison) {
      return [];
    }
    const groups = this.displayedPdls().map((pdl) => {
      const factor = scale ? this._pdlFactor(pdl) : 1;
      return (this._itemFor(pdl.id)?.annuelles ?? [])
        .filter(isConsommationSiteAnnuelleHorsReseau)
        .map((item) => ({
          annee: item.annee,
          quantite: item.quantite * factor,
          statut: item.statut,
          nombreLivraisons: item.nombreLivraisons,
        }));
    });
    return sumProratedLivraisonAnnual(groups);
  }
}
