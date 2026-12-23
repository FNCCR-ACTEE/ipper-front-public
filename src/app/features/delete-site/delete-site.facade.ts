import { computed, inject, Injectable, signal } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import { SiteStore } from '@domains/sites/sites.store';
import { NotificationService } from '@shared/components/notification/notification.service';
import { resolvePdlDeletionPlan } from './delete-site-pdl-choices';
import {
  DELETE_SITE_TUNNEL_STEPS_WITH_PDLS,
  DELETE_SITE_TUNNEL_STEPS_WITHOUT_PDLS,
} from './delete-site-tunnel-steps.constants';
import { DeleteSiteReason, PdlDeletionChoice } from './delete-site.model';
import { DeleteSiteStore } from './delete-site.store';

@Injectable()
export class DeleteSiteFacade {
  private readonly _store = inject(DeleteSiteStore);
  private readonly _siteStore = inject(SiteStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _notification = inject(NotificationService);

  private readonly _currentStep = signal(1);
  private readonly _reason = signal<DeleteSiteReason>('error');
  private readonly _choices = signal<Record<string, PdlDeletionChoice>>({});
  private readonly _plan = computed(() =>
    resolvePdlDeletionPlan(this._store.sitePdls(), this._choices()),
  );

  public readonly steps = computed(() =>
    this._store.hasPdls()
      ? DELETE_SITE_TUNNEL_STEPS_WITH_PDLS
      : DELETE_SITE_TUNNEL_STEPS_WITHOUT_PDLS,
  );
  public readonly currentStep = this._currentStep.asReadonly();
  public readonly reason = this._reason.asReadonly();
  public readonly isLastStep = computed(
    () => this._currentStep() === this.steps().length,
  );
  public readonly isStepActive = computed(() => {
    if (this._currentStep() === 1) return !!this._reason();
    if (this._currentStep() === 2 && this._store.hasPdls()) {
      const { toDissociate, toDelete } = this._plan();
      return toDissociate.length + toDelete.length === this._store.sitePdlsLength();
    }
    return true;
  });
  public readonly sitePdls = this._store.sitePdls;
  public readonly sitePdlsLength = this._store.sitePdlsLength;
  public readonly siteName = this._store.siteName;
  public readonly deletedPdls = computed(() => this._plan().toDelete);

  public readonly isDissociate = (pdlId: string): boolean =>
    this._plan().toDissociate.includes(pdlId);
  public readonly isDelete = (pdlId: string): boolean =>
    this._plan().toDelete.includes(pdlId);
  public readonly addToDissociate = (pdlId: string): void =>
    this._choose(pdlId, 'dissociate');
  public readonly addToDelete = (pdlId: string): void => this._choose(pdlId, 'delete');

  public setSelectedSiteId(siteId: string): void {
    this._siteStore.setSelectedSiteId(siteId);
  }

  public leaveTunnel(): void {
    this._navigation.goToPreviousMainPage();
  }

  public goToNextStep(): void {
    this._currentStep.update((step) => step + 1);
  }

  public goToStep(step: number): void {
    if (this._store.isDeletePending()) return;
    if (step >= 1 && step < this._currentStep()) {
      this._currentStep.set(step);
    }
  }

  public async deleteSite(): Promise<void> {
    const deletedSite = await this._siteStore.deleteSite(this.deletedPdls());
    if (deletedSite.status === 'success') {
      this._notification.success({ description: 'Le site a bien été supprimé' });
      this._navigation.navigate(['sites']);
    }
  }

  private _choose(pdlId: string, choice: PdlDeletionChoice): void {
    this._choices.update((choices) => ({ ...choices, [pdlId]: choice }));
  }
}
