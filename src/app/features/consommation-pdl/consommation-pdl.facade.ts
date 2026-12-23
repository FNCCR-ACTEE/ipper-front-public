import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';
import { LivraisonResponse } from '@domains/livraisons-pdl/livraisons-pdl-types';
import { ConsommationResponse } from '@domains/consommations-pdl/consommations-pdl-types';
import { ConsommationPeriod } from '@domains/consommations-pdl/consommations-pdl.utils';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { ConsommationEauPdlUseCases } from '@features/consommation-eau-pdl/consommation-eau-pdl.use-cases';
import { ConsommationPdlUseCases } from './consommation-pdl.use-cases';
import { ConsommationPdlStore } from './consommation-pdl.store';

@Injectable()
export class ConsommationPdlFacade {
  private readonly _store = inject(ConsommationPdlStore);
  private readonly _consommationUseCases = inject(ConsommationPdlUseCases);
  private readonly _waterUseCases = inject(ConsommationEauPdlUseCases);
  private readonly _livraisonStore = inject(PdlLivraisonsStore);
  private readonly _pdlStore = inject(PdlsStore);
  private readonly _router = inject(Router);
  private _pendingCreationOpened = false;

  public readonly isLivraison = this._store.isLivraison;
  public readonly isWaterMeter = this._store.isWaterMeter;
  public readonly isMonthlyViewAvailable = this._store.isMonthlyViewAvailable;
  public readonly consommationRows = this._store.consommationRows;
  public readonly filteredConsommationRows = this._store.filteredConsommationRows;
  public readonly consommationFilters = this._store.consommationFilters;
  public readonly consommationYearFilter = this._store.consommationYearFilter;
  public readonly consommationMonthFilter = this._store.consommationMonthFilter;
  public readonly consommationSourceFilter = this._store.consommationSourceFilter;
  public readonly availableConsommationYears = this._store.availableConsommationYears;
  public readonly availableConsommationMonths = this._store.availableConsommationMonths;
  public readonly availableConsommationSources = this._store.availableConsommationSources;
  public readonly setConsommationYearFilter = this._store.setConsommationYearFilter;
  public readonly setConsommationMonthFilter = this._store.setConsommationMonthFilter;
  public readonly setConsommationSourceFilter = this._store.setConsommationSourceFilter;
  public readonly resetConsommationFilters = this._store.resetConsommationFilters;
  public readonly livraisonRows = this._store.livraisonRows;
  public readonly resultCount = this._store.resultCount;
  public readonly totalCount = this._store.totalCount;
  public readonly isLoading = this._store.isLoading;
  public readonly hasEmptyHistory = this._store.hasEmptyHistory;
  public readonly emptyMessage = this._store.emptyMessage;
  public readonly cardTitle = this._store.cardTitle;
  public readonly canWrite = this._store.canWrite;
  public readonly canDelete = this._store.canDelete;
  public readonly selectedPdl = this._pdlStore.selectedPdl;
  public readonly unitPdl = this._store.unitPdl;
  public readonly chartUnit = this._store.chartUnit;
  public readonly canSwitchChartUnit = this._store.canSwitchChartUnit;
  public readonly conversionCoefficient = this._store.conversionCoefficient;
  public readonly equivalenceTooltip = this._store.equivalenceTooltip;
  public readonly energieFinaleKind = this._store.energieFinaleKind;
  public readonly chartSeriesUnit = this._store.chartSeriesUnit;
  public readonly setChartUnit = this._store.setChartUnit;
  public readonly annualLivraisons = this._store.annualLivraisons;
  public readonly annualLivraisonsIsLoading = this._store.annualLivraisonsIsLoading;
  public readonly hasNoAnnualLivraisons = this._store.hasNoAnnualLivraisons;
  public readonly annualConsommations = this._store.annualConsommations;
  public readonly annualConsommationsIsLoading = this._store.annualConsommationsIsLoading;
  public readonly hasNoAnnualConsommations = this._store.hasNoAnnualConsommations;
  public readonly connectedDistributorLabel = this._store.connectedDistributorLabel;
  public readonly isConnectedDistributor = this._store.isConnectedDistributor;
  public readonly comparaisonTitle = this._store.comparaisonTitle;
  public readonly comparaisonMensuelleTitle = this._store.comparaisonMensuelleTitle;
  public readonly comparaisonYAxisLabel = this._store.comparaisonYAxisLabel;
  public readonly comparaisonMensuelleYAxisLabel =
    this._store.comparaisonMensuelleYAxisLabel;
  public readonly annualChartData = this._store.annualChartData;
  public readonly annualChartCategoryAlerts = this._store.annualChartCategoryAlerts;
  public readonly annualChartCategoryConflicts = this._store.annualChartCategoryConflicts;
  public readonly annualChartCategoryEmpties = this._store.annualChartCategoryEmpties;
  public readonly comparaisonMensuelleCategories =
    this._store.comparaisonMensuelleCategories;
  public readonly comparaisonMensuelleSeries = this._store.comparaisonMensuelleSeries;
  public readonly comparaisonMensuelleContext = this._store.comparaisonMensuelleContext;
  public readonly formatAnnualChartTooltip = this._store.formatAnnualChartTooltip;
  public readonly visibleYears = this._store.visibleYears;
  public readonly comparaisonMensuelleAvailableYears =
    this._store.comparaisonMensuelleAvailableYears;
  public readonly comparaisonMensuelleChartSeries =
    this._store.comparaisonMensuelleChartSeries;
  public readonly comparaisonMensuelleGroupedBarSeries =
    this._store.comparaisonMensuelleGroupedBarSeries;
  public readonly formatComparaisonMensuelleTooltip =
    this._store.formatComparaisonMensuelleTooltip;
  public readonly isYearVisible = this._store.isYearVisible;
  public readonly isYearToggleBlocked = this._store.isYearToggleBlocked;
  public readonly canResetYears = this._store.canResetYears;
  public readonly hasVisibleComparaisonYears = this._store.hasVisibleComparaisonYears;
  public readonly toggleYear = this._store.toggleYear;
  public readonly resetYears = this._store.resetYears;

  public async addConsommation(): Promise<void> {
    if (this.isWaterMeter()) {
      await this._waterUseCases.openCreate();
      return;
    }
    const selectedPdl = this._pdlStore.selectedPdl();
    if (!this.isLivraison() && selectedPdl) {
      await this._consommationUseCases.openCreate(selectedPdl);
    }
  }

  public addLivraison(): void {
    if (this.isLivraison()) {
      const selectedPdl = this._pdlStore.selectedPdl();
      if (selectedPdl) {
        this._livraisonStore.enterLivraison(selectedPdl);
      }
    }
  }

  public openPendingCreation(pendingPdlId: string | null | undefined): void {
    const pdl = this._pdlStore.selectedPdl();
    if (this._pendingCreationOpened || !pendingPdlId || !pdl || pdl.id !== pendingPdlId) {
      return;
    }

    this._pendingCreationOpened = true;
    if (this.isLivraison()) {
      this.addLivraison();
    } else {
      this.addConsommation();
    }
    void this._router.navigate([], {
      queryParams: { openConsumption: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  public async editConsommation(consommation: ConsommationResponse): Promise<void> {
    const pdl = this._pdlStore.selectedPdl();
    if (pdl) {
      await this._consommationUseCases.openEdit(consommation, pdl);
    }
  }

  public async createManualEntry(period: ConsommationPeriod): Promise<void> {
    const pdl = this._pdlStore.selectedPdl();
    if (pdl) {
      await this._consommationUseCases.openCreateManualEntry(pdl, period);
    }
  }

  public async createCorrection(consommation: ConsommationResponse): Promise<void> {
    await this._consommationUseCases.openCreateCorrection(
      consommation,
      this.unitPdl(),
      this.connectedDistributorLabel(),
    );
  }

  public async editCorrection(consommation: ConsommationResponse): Promise<void> {
    const pdl = this._pdlStore.selectedPdl();
    if (pdl) {
      await this._consommationUseCases.openEditCorrection(consommation, pdl);
    }
  }

  public async restoreApiValue(consommation: ConsommationResponse): Promise<void> {
    await this._consommationUseCases.restoreApiValue(
      consommation,
      this.connectedDistributorLabel(),
    );
  }

  public async deleteManualEntry(consommation: ConsommationResponse): Promise<void> {
    await this._consommationUseCases.openDeleteManualEntry(consommation);
  }

  public async resolveConflict(consommation: ConsommationResponse): Promise<void> {
    await this._consommationUseCases.openResolveConflict(
      consommation,
      this.unitPdl(),
      this.connectedDistributorLabel(),
    );
  }

  public async deleteConsommation(consommationId: string): Promise<void> {
    await this._consommationUseCases.openDelete(consommationId);
  }

  public editLivraison(livraison: LivraisonResponse): void {
    const selectedPdl = this._pdlStore.selectedPdl();
    if (selectedPdl) {
      this._livraisonStore.editEnterLivraison(livraison, selectedPdl);
    }
  }

  public deleteLivraison(livraisonId: string): void {
    this._livraisonStore.deleteLivraison(livraisonId);
  }
}
