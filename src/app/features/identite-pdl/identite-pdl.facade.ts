import { computed, effect, inject, Injectable } from '@angular/core';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { ConsentementsStore } from '@domains/consentements/consentements.store';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { ConsommationEauPdlUseCases } from '@features/consommation-eau-pdl/consommation-eau-pdl.use-cases';
import { ConsommationPdlUseCases } from '@features/consommation-pdl/consommation-pdl.use-cases';
import { PdlDetailsStore } from '@features/identite-pdl/identite-pdl.store';
import { NotificationService } from '@shared/components/notification/notification.service';

@Injectable()
export class PdlDetailsFacade {
  private readonly _store = inject(PdlDetailsStore);
  private readonly _consommationUseCases = inject(ConsommationPdlUseCases);
  private readonly _waterUseCases = inject(ConsommationEauPdlUseCases);
  private readonly _pdlLivraisonStore = inject(PdlLivraisonsStore);
  private readonly _formService = inject(PdlSignalFormService);
  private readonly _notification = inject(NotificationService);
  private readonly _navigation = inject(NavigationService);
  private readonly _consentementsStore = inject(ConsentementsStore);

  public readonly selectedPdl = this._store.selectedPdl;
  public readonly selectedPdlEnergyInfo = this._store.selectedPdlEnergyInfo;
  public readonly selectedPdlName = this._store.selectedPdlName;
  public readonly selectedPdlSiteNameList = this._store.selectedPdlSiteNameList;
  public readonly isOrphan = this._store.isOrphan;
  public readonly isEclairagePublic = this._store.isEclairagePublic;
  public readonly armoireName = this._store.armoireName;
  public readonly armoireAdresse = this._store.armoireAdresse;
  public readonly canEditRattachement = this._store.canEditRattachement;
  public readonly isCommunicant = this._store.isCommunicant;
  public readonly isEditPdlInEditing = this._store.isEditPdlInEditing;
  public readonly detailOpened = this._store.detailOpened;
  public readonly sitesRepartition = this._store.sitesRepartition;
  public readonly isRepartitionPerSite = this._store.isRepartitionPerSite;
  public readonly remainingPercentage = this._store.remainingPercentage;
  public readonly totalPercentage = this._store.totalPercentage;
  public readonly hoveredSiteId = this._store.hoveredSiteId;
  public readonly selectedSiteId = this._store.selectedSiteId;
  public readonly editPdlForm = this._formService.form;
  public readonly kpis = this._store.kpis;
  public readonly isLivraisonHistory = this._store.isLivraisonHistory;
  public readonly pdlHistoryType = this._store.pdlHistoryType;
  public readonly canDelete = this._store.canDelete;
  public readonly canWrite = this._store.canWrite;
  public readonly isWaterMeter = this._store.isWaterMeter;
  public readonly canAddConsommation = this._store.canAddConsommation;

  public readonly kpisCurrentYear = computed(() => this.kpis().currentYear);

  public readonly showKpisEmptyState = computed<boolean>(() => {
    if (!this.selectedPdl() || this.kpis().isLoading || this.kpis().hasError) {
      return false;
    }

    return this.kpis().cards.length === 0;
  });

  readonly canGiveConsent = computed(
    () =>
      this.selectedPdl()?.typeEnergie === 'electricite' &&
      this._consentementsStore.canGiveElectricityConsentement(),
  );

  constructor() {
    effect(() => {
      const selectedPdl = this._store.selectedPdl();
      this._formService.setReadOnly(true);
      if (selectedPdl) {
        this._formService.hydrate(selectedPdl);
      }
    });
  }

  public setSelectedPdl(pdlId: string | null): void {
    this._store.setSelectedPdl(pdlId);
  }

  public setEditMode(isEditMode: boolean): void {
    if (isEditMode) {
      if (!this.detailOpened()) {
        this.toggleDetails();
      }
      this._store.enterEditMode();
    } else {
      this._store.leaveEditMode();
    }
    this._formService.setReadOnly(!isEditMode);
  }

  public resetChanges(): void {
    const selectedPdl = this.selectedPdl();
    this.setEditMode(false);
    if (selectedPdl) {
      this._formService.hydrate(selectedPdl);
    }
  }

  public toggleDetails(): void {
    if (this.detailOpened()) {
      this._store.closeDetails();
    } else {
      this._store.openDetails();
    }
  }

  public async updatePdl(): Promise<void> {
    const formValues = this._formService.getPayload();
    const response = await this._store.updatePdl(formValues);
    if (response.status === 'success') {
      this.setEditMode(false);
      this._notification.success({
        description: `Le PDL "${response.value.pdlIdentifier}" a bien été modifié.`,
      });
    }
  }

  public toggleRepartition(siteId: string): void {
    this._store.toggleRepartition(siteId);
  }

  public hoverRepartition(siteId: string | null): void {
    this._store.hoverSite(siteId);
  }

  public goToSite(siteId: string): void {
    this._navigation.navigate(['sites', siteId, 'identite']);
  }

  public async addConsommation(): Promise<void> {
    if (this.isWaterMeter()) {
      await this._waterUseCases.openCreate();
      return;
    }
    if (!this._store.isLivraisonHistory()) {
      const selectedPdl = this.selectedPdl();
      if (selectedPdl) {
        await this._consommationUseCases.openCreate(selectedPdl);
      }
    }
  }

  public addLivraison(): void {
    if (this._store.isLivraisonHistory()) {
      const selectedPdl = this.selectedPdl();
      if (selectedPdl) {
        this._pdlLivraisonStore.enterLivraison(selectedPdl);
      }
    }
  }

  public navigateToConsentements(): void {
    this._navigation.goTo(IpperRoutes.CONSENTEMENTS);
  }

  public editRepartition(): void {
    const pdlId = this.selectedPdl()?.id;
    if (pdlId) {
      this._navigation.navigate(['pdl', pdlId, 'edit-repartition']);
    }
  }

  public editRattachement(): void {
    const pdlId = this.selectedPdl()?.id;
    if (pdlId) {
      this._navigation.navigate(['pdl', pdlId, 'edit-armoire']);
    }
  }

  public goToEclairagePublic(): void {
    this._navigation.goTo(IpperRoutes.ECLAIRAGE_PUBLIC);
  }

  public goToDeletePdl(pdlId: string): void {
    this._navigation.navigate(['pdl', pdlId, 'delete-pdl']);
  }
}
