import { inject, Injectable, signal } from '@angular/core';
import { submit } from '@angular/forms/signals';
import { ConsommationEauSaisieFormService } from '@domains/consommations-eau/form/consommation-eau-saisie.service';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { extractLineErrors } from '@domains/consommations-eau/consommations-eau.utils';
import { injectModal } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { getMessageError } from '@shared/tools/error-messages';
import { SaisieConsommationEauStore } from './saisie-consommation-eau.store';
import { saisieSuccessMessage } from './saisie-consommation-eau.utils';
import { SaisieConsommationEauModalComponent } from './ui/saisie-consommation-eau-modal/saisie-consommation-eau-modal.component';

const REJECTED_LINES_MESSAGE =
  'Rien n’a été enregistré : corrigez les lignes signalées, puis validez de nouveau.';

@Injectable()
export class SaisieConsommationEauFacade {
  private readonly _store = inject(SaisieConsommationEauStore);
  private readonly _consommationsEauStore = inject(ConsommationsEauStore);
  private readonly _formService = inject(ConsommationEauSaisieFormService);
  private readonly _modal = injectModal();
  private readonly _notification = inject(NotificationService);
  private readonly _pdlId = signal<string | null>(null);

  readonly form = this._formService.form;
  readonly isReady = this._formService.isReady;
  readonly isFirstEntry = this._formService.isFirstEntry;
  readonly allYearsEntered = this._formService.allYearsEntered;
  readonly canAddRow = this._formService.canAddRow;
  readonly canRemoveRow = this._formService.canRemoveRow;
  readonly yearOptions = this._formService.yearOptions;
  readonly hasHistoryError = this._store.hasHistoryError;
  readonly isSaving = this._store.isSaving;

  async open(pdlId: string): Promise<void> {
    this._pdlId.set(pdlId);
    this._formService.markLoading();
    const closed = this._modal.open({
      type: 'open',
      component: SaisieConsommationEauModalComponent,
      title: 'Ajouter une consommation d’eau',
      size: 'xsmall',
    });
    await this._consommationsEauStore.loadEntryHistory(pdlId);
    this._formService.reset();
    await closed;
  }

  addRow(): void {
    this._formService.addRow();
  }

  removeRow(index: number): void {
    this._formService.removeRow(index);
  }

  cancel(): void {
    this._modal.close();
  }

  async save(): Promise<void> {
    const pdlId = this._pdlId();
    if (!pdlId) {
      return;
    }
    const years = this._formService.savedYears();
    await submit(this.form, {
      action: async () => {
        const result = await this._consommationsEauStore.createYears(
          this._formService.getPayload(pdlId),
        );
        if (result.status === 'success') {
          this._notification.success({ description: saisieSuccessMessage(years) });
          this._modal.close();
          return undefined;
        }
        if (result.status !== 'error') {
          return undefined;
        }
        const lineErrors = extractLineErrors(result.error);
        this._notification.error({
          description: lineErrors.length
            ? REJECTED_LINES_MESSAGE
            : getMessageError('ER_001'),
        });
        return this._formService.toServerErrors(lineErrors);
      },
    });
  }
}
