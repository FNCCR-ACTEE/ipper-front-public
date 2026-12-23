import { NotificationService } from '@shared/components/notification/notification.service';
import { computed, effect, inject, Injectable } from '@angular/core';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { TYPE_RATTACHEMENT } from '@domains/pdls/models/pdl-type-rattachement.model';
import { PDL_TYPE_RATTACHEMENT_PARAM } from '@features/pdls/pdl-filters.models';
import { ConsommationEclairagePublic } from '@domains/consommation-eclairage-public/consommation-eclairage-public.models';
import { AddConsommationEclairagePublicModalComponent } from '@features/eclairage-public/modals/add-consommation-eclairage-public-modal/add-consommation-eclairage-public-modal.component';
import { EditConsommationEclairagePublicModalComponent } from '@features/eclairage-public/modals/edit-consommation-eclairage-public-modal/edit-consommation-eclairage-public-modal.component';
import { EclairagePublicForm } from '@features/eclairage-public/eclairage-public.form';
import { EclairagePublicStore } from '@features/eclairage-public/eclairage-public.store';
import { injectModal } from '@shared/components/modal/modal.service';

@Injectable()
export class EclairagePublicFacade {
  private readonly _eclairagePublicStore = inject(EclairagePublicStore);
  private readonly _modal = injectModal();
  private readonly _navigation = inject(NavigationService);
  private readonly _notification = inject(NotificationService);
  private readonly _eclairagePublicConsommationFormService = inject(EclairagePublicForm);
  public readonly isAllDataFilled = this._eclairagePublicStore.isAllDataFilled;
  public readonly emptyYears = this._eclairagePublicStore.emptyYears;
  public readonly consommationEclairagePublicForm =
    this._eclairagePublicConsommationFormService.form;
  public readonly yearSelectOptions = this._eclairagePublicStore.yearSelectOptions;
  public readonly consommationsPerYearList =
    this._eclairagePublicStore.consommationsPerYearList;
  public readonly consommationsPerYearMap =
    this._eclairagePublicStore.consommationsPerYearMap;
  public readonly hasNoConsommations = this._eclairagePublicStore.hasNoConsommations;
  public readonly consumptionSeries = this._eclairagePublicStore.consumptionSeries;
  public readonly chartBarColor = this._eclairagePublicStore.chartBarColor;
  public readonly hasData = this._eclairagePublicStore.hasData;
  public readonly canWrite = this._eclairagePublicStore.canWrite;
  public readonly isLoading = this._eclairagePublicStore.isLoading;
  public readonly metersCount = this._eclairagePublicStore.metersCount;
  public readonly showEmptyState = computed(
    () => !this.isLoading() && this.hasNoConsommations(),
  );

  constructor() {
    effect(() => {
      const emptyYears = this.emptyYears();
      this._eclairagePublicConsommationFormService.updateYear(emptyYears[0]);
    });
  }

  public goToMeters(): void {
    this._navigation.navigate([IpperRoutes.PDL], {
      [PDL_TYPE_RATTACHEMENT_PARAM]: TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE,
    });
  }

  public openAddConsommation(): void {
    this._eclairagePublicConsommationFormService.resetConsommations();
    this._modal.open({
      type: 'open',
      component: AddConsommationEclairagePublicModalComponent,
      title: 'Renseigner des données',
      size: 'large',
    });
  }

  public openEditConsommation(consoId: string): void {
    const consommation = this.consommationsPerYearMap()[consoId];
    if (consommation) {
      this._eclairagePublicConsommationFormService.hydrate(consommation);
    }
    this._modal.open({
      type: 'open',
      component: EditConsommationEclairagePublicModalComponent,
      title: 'Modifier des données',
      size: 'large',
    });
  }

  closeSaveConsommationModal(): void {
    this._modal.close();
  }

  async saveConsommation(edit: boolean = false): Promise<void> {
    const filledYear = this.consommationEclairagePublicForm.controls.annee.value;
    const method = edit ? 'editConsommation' : 'addConsommation';

    const payload = {
      ...this.consommationEclairagePublicForm.getRawValue(),
      id: this._eclairagePublicStore
        .consommationsPerYearList()
        .find((data) => data.annee === filledYear)?.id,
    };

    const response = await this._eclairagePublicStore[method](payload);

    if (response.status === 'success') {
      this._notification.success({
        description: `Vos consommations d'éclairage public pour l'année ${filledYear} ont bien été enregistrées.`,
      });
      this._modal.close();
    }
    if (response.status === 'error') {
      this._notification.error({
        description: "Une erreur est survenue à l'enregistrement de vos consommations.",
      });
    }
  }

  public hasValue(consommation: ConsommationEclairagePublic | undefined): boolean {
    if (consommation === undefined) {
      return false;
    }
    return consommation.nombrePointsLumineux > 0 || consommation.donneePointsLumineux > 0;
  }

  protected hasConsoValue(
    consommation: ConsommationEclairagePublic | undefined | null,
  ): boolean {
    return this._eclairagePublicStore.hasConsoValue(consommation);
  }
}
