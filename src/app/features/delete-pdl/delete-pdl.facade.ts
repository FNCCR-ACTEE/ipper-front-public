import { computed, inject, Injectable, signal } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { NotificationService } from '@shared/components/notification/notification.service';
import { DELETE_PDL_TUNNEL_STEPS } from './delete-pdl-tunnel-steps.constants';
import { DeletePdlReason } from './delete-pdl.model';
import { DeletePdlStore } from './delete-pdl.store';

@Injectable()
export class DeletePdlFacade {
  private readonly _store = inject(DeletePdlStore);
  private readonly _pdlsStore = inject(PdlsStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _notification = inject(NotificationService);

  private readonly _currentStep = signal(1);
  private readonly _reason = signal<DeletePdlReason>('error');

  public readonly steps = DELETE_PDL_TUNNEL_STEPS;
  public readonly currentStep = this._currentStep.asReadonly();
  public readonly reason = this._reason.asReadonly();
  public readonly isLastStep = computed(() => this._currentStep() === this.steps.length);
  public readonly isStepActive = computed(
    () => this._currentStep() !== 1 || !!this._reason(),
  );
  public readonly pdlName = this._store.pdlName;
  public readonly sites = this._store.sites;
  public readonly isMultiSite = this._store.isMultiSite;
  public readonly dataCount = this._store.dataCount;

  public setSelectedPdlId(pdlId: string): void {
    this._pdlsStore.setSelectedPdl(pdlId);
  }

  public leaveTunnel(): void {
    this._navigation.goToPreviousMainPage();
  }

  public goToNextStep(): void {
    this._currentStep.update((step) => step + 1);
  }

  public goToPreviousStep(): void {
    this._currentStep.update((step) => step - 1);
  }

  public goToStep(step: number): void {
    if (this._store.isDeletePending()) return;
    if (step >= 1 && step < this._currentStep()) {
      this._currentStep.set(step);
    }
  }

  public async deletePdl(): Promise<void> {
    const result = await this._pdlsStore.delete(this._store.selectedPdlId() ?? '');
    if (result.status === 'success') {
      this._notification.success({ description: 'Le PDL a bien été supprimé' });
      this._navigation.navigate(['pdl']);
    }
  }
}
