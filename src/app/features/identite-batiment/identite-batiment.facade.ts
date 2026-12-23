import { effect, inject, Injectable } from '@angular/core';
import { SiteStore } from '@domains/sites/sites.store';
import { injectModal } from '@shared/components/modal/modal.service';
import { UsagesUtils } from '@shared/tools/usages.utils';
import { HpeModalComponent } from './modals/hpe-modal/hpe-modal.component';
import { IdentiteBatimentStore } from './identite-batiment.store';
import { UpdateBatimentFormService } from './identite-batiment.form';

@Injectable()
export class IdentiteBatimentFacade {
  private readonly _batimentsStore = inject(IdentiteBatimentStore);
  private readonly _updateBatimentFormService = inject(UpdateBatimentFormService);
  private readonly _siteStore = inject(SiteStore);
  private readonly _modal = injectModal();
  private _syncedBatimentId: string | null = null;

  public readonly adresseOptions = this._batimentsStore.adresseOptions;
  public readonly adresseSuggestionsEmpty = this._batimentsStore.adresseSuggestionsEmpty;
  public readonly adresseDisplay = this._batimentsStore.adresseDisplay;
  public readonly selectedBatiment = this._batimentsStore.selectedBatiment;
  public readonly selectedSite = this._siteStore.selectedSite;
  public readonly batimentEditOpen = this._batimentsStore.batimentEditOpen;
  public readonly surfaceForm = this._updateBatimentFormService.surfaceForm;
  public readonly isSurfaceFormEditMode =
    this._updateBatimentFormService.isSurfaceFormEditMode;
  public readonly generalForm = this._updateBatimentFormService.generalForm;
  public readonly isGeneralFormEditMode =
    this._updateBatimentFormService.isGeneralFormEditMode;
  public readonly usageOptions = UsagesUtils.usageOptions;
  public readonly canWrite = this._batimentsStore.canWrite;
  public readonly hpeForm = this._updateBatimentFormService.hpeForm;
  public readonly hpeDataBatimentSelected = this._batimentsStore.hpeDataSelectedBatiment;
  public readonly hpeEnCoursData = this._batimentsStore.hpeEnCoursData;
  public readonly hpeAtteintData = this._batimentsStore.hpeAtteintData;

  constructor() {
    effect(
      () => {
        const batimentSelected = this._batimentsStore.selectedBatiment();

        if (!batimentSelected) {
          this._syncedBatimentId = null;
          return;
        }

        const batimentId = batimentSelected.id;
        const isNewBatiment = batimentId !== this._syncedBatimentId;
        const isEditing =
          this._updateBatimentFormService.isGeneralFormEditMode() ||
          this._updateBatimentFormService.isSurfaceFormEditMode();

        if (isNewBatiment) {
          this._syncedBatimentId = batimentId;
          this._updateBatimentFormService.init(batimentSelected);
          this._updateBatimentFormService.toggleSurfaceFormEditMode(false);
          this._updateBatimentFormService.toggleGeneralFormEditMode(false);
          return;
        }

        if (!isEditing) {
          this._updateBatimentFormService.hydrateSurfaceForm(batimentSelected);
          this._updateBatimentFormService.hydrateGeneralForm(batimentSelected);
        }
      },
      { allowSignalWrites: true },
    );
  }

  public readonly missingRequiredCount =
    this._updateBatimentFormService.missingRequiredFormCount;

  public openBatimentEdit(): void {
    this._batimentsStore.openBatimentEdit();
  }

  public closeBatimentEdit(): void {
    this._batimentsStore.closeBatimentEdit();
  }

  public toggleSurfaceFormEditMode() {
    this._updateBatimentFormService.toggleSurfaceFormEditMode();
  }

  public cancelSurfaceFormEdition() {
    const batimentSelected = this._batimentsStore.selectedBatiment();
    if (batimentSelected) {
      this._updateBatimentFormService.hydrateSurfaceForm(batimentSelected);
    }
    this._updateBatimentFormService.toggleSurfaceFormEditMode(false);
  }

  public toggleGeneralFormEditMode() {
    this._updateBatimentFormService.toggleGeneralFormEditMode();
  }

  public cancelGeneralFormEdition() {
    const batimentSelected = this._batimentsStore.selectedBatiment();
    if (batimentSelected) {
      this._updateBatimentFormService.hydrateGeneralForm(batimentSelected);
    }
    this._updateBatimentFormService.toggleGeneralFormEditMode(false);
  }

  public saveSurface(): Promise<void> {
    return this._updateBatimentFormService.saveSurface();
  }

  public saveGeneral(): Promise<void> {
    return this._updateBatimentFormService.saveGeneral();
  }

  public openHpeModal(): void {
    this._updateBatimentFormService.resetHpeForm();
    this._modal.open({
      type: 'open',
      component: HpeModalComponent,
      title: 'Performance énergétique',
      size: 'large',
    });
  }

  public closeHpeModal(): void {
    this._modal.close();
  }

  public async saveHpe(): Promise<void> {
    await this._updateBatimentFormService.saveHpe();
    this.closeHpeModal();
  }
}
