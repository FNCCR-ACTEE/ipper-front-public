import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { OpStore } from '@domains/op/op.store';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { NotificationService } from '@shared/components/notification/notification.service';
import { NavigationService } from '@core/navigation/navigation.service';
import { EditPdlRepartitionStore } from './edit-pdl-repartition.store';

export type EditRepartitionView = 'repartition' | 'site-selection';

@Injectable()
export class EditPdlRepartitionFacade {
  private readonly _pdlsStore = inject(PdlsStore);
  private readonly _formService = inject(PdlSignalFormService);
  private readonly _store = inject(EditPdlRepartitionStore);
  private readonly _opStore = inject(OpStore);
  private readonly _router = inject(Router);
  private readonly _notification = inject(NotificationService);
  private readonly _navigation = inject(NavigationService);

  private _pdlId: string | null = null;

  public readonly view = signal<EditRepartitionView>('repartition');
  public readonly repartitionType = this._formService.repartitionType;
  public readonly totalPercentage = this._formService.totalPercentage;
  public readonly missedPercentage = this._formService.missedPercentage;

  public readonly isRepartitionValid = computed(
    () =>
      this._formService.form.distribution().valid() &&
      this._formService.totalPercentage() <= 100 &&
      this._formService.totalPercentage() > 0,
  );

  public init(pdlId: string): void {
    this._pdlId = pdlId;
    this._pdlsStore.setSelectedPdl(pdlId);
    const pdl = this._pdlsStore.pdlListEntityMap()[pdlId];
    if (pdl) {
      void this.initRepartitionForm(pdl);
    }
  }

  private async initRepartitionForm(pdl: PointDeLivraison): Promise<void> {
    const siteIds = pdl.distribution.items.map((item) => item.siteId);
    await this._store.loadBatimentsForSites(siteIds);
    this._formService.setReadOnly(false);
    this._formService.hydrate(pdl);
  }

  public switchRepartitionType(type: 'site' | 'batiment'): void {
    if (type === 'batiment') {
      const items = this._store.enrichDistributionWithBatiments(
        this._formService.model().distribution.items,
      );
      this._formService.model.update((model) => ({
        ...model,
        distribution: { items },
      }));
    }
    this._formService.switchRepartitionType(type);
  }

  public goToSiteSelection(): void {
    this.view.set('site-selection');
  }

  public backToRepartition(): void {
    this.view.set('repartition');
  }

  public quitWithoutSaving(): void {
    this._navigation.goToPreviousMainPage();
  }

  public async saveRepartition(): Promise<void> {
    const pdlId = this._pdlId;
    if (!pdlId) {
      return;
    }

    const payload = this._formService.getPayload();
    const response = await this._pdlsStore.update({
      ...payload,
      id: pdlId,
      opId: this._opStore.selectedOpId() ?? '',
    });

    if (response.status === 'success') {
      this._notification.success({
        description: `La répartition du PDL "${response.value.pdlIdentifier}" a bien été modifiée.`,
      });
      this.navigateToIdentite();
    }
  }

  private navigateToIdentite(): void {
    const pdlId = this._pdlId;
    const opId = this._opStore.selectedOpId();
    if (!pdlId || !opId) {
      return;
    }
    void this._router.navigate(['app', opId, 'pdl', pdlId, 'identite']);
  }
}
