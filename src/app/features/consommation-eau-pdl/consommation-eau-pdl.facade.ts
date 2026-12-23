import { inject, Injectable } from '@angular/core';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { injectModal } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  ConfirmDeleteEntityComponent,
  ConfirmDeleteEntityData,
} from '@shared/modals/confirm-delete-entity/confirm-delete-entity.component';
import { ConsommationEauPdlStore } from './consommation-eau-pdl.store';
import { ConsommationEauPdlUseCases } from './consommation-eau-pdl.use-cases';
import {
  deletedYearsMessage,
  deleteYearsModalMessage,
  deleteYearsModalTitle,
  resolveWaterYearSave,
  WaterHistoryRow,
} from './consommation-eau-pdl.utils';

export const TERMINATE_EDIT_SUCCESS_MESSAGE =
  'Vos modifications ont bien été enregistrées.';

@Injectable()
export class ConsommationEauPdlFacade {
  private readonly _store = inject(ConsommationEauPdlStore);
  private readonly _waterStore = inject(ConsommationsEauStore);
  private readonly _pdlStore = inject(PdlsStore);
  private readonly _useCases = inject(ConsommationEauPdlUseCases);
  private readonly _notification = inject(NotificationService);
  private readonly _modal = injectModal();
  private _pendingChanges: Promise<unknown> = Promise.resolve();

  public readonly unit = this._store.unit;
  public readonly rows = this._store.rows;
  public readonly resultCount = this._store.resultCount;
  public readonly canWrite = this._store.canWrite;
  public readonly canDelete = this._store.canDelete;
  public readonly isEditing = this._store.isEditing;
  public readonly saveState = this._store.saveState;
  public readonly minutesSinceLastSave = this._store.minutesSinceLastSave;
  public readonly selectedCount = this._store.selectedCount;
  public readonly isYearSelected = this._store.isYearSelected;
  public readonly toggleYearSelection = this._store.toggleYearSelection;
  public readonly chartTitle = this._store.chartTitle;
  public readonly chartYAxisLabel = this._store.chartYAxisLabel;
  public readonly chartData = this._store.chartData;
  public readonly chartEmptyYears = this._store.chartEmptyYears;
  public readonly formatChartTooltip = this._store.formatChartTooltip;

  public async addConsumption(): Promise<void> {
    if (this.canWrite()) {
      await this._useCases.openCreate();
    }
  }

  public enterEditMode(): void {
    if (this.canWrite()) {
      this._store.enterEditMode();
    }
  }

  public leaveEditMode(): void {
    this._store.leaveEditMode();
  }

  public async finishEditing(): Promise<void> {
    await this._pendingChanges;
    if (!this.isEditing()) {
      return;
    }
    const hasFailedSaves = this._store.failedSaves().length > 0;
    this._store.leaveEditMode();
    if (!hasFailedSaves) {
      this._notification.success({ description: TERMINATE_EDIT_SUCCESS_MESSAGE });
    }
  }

  public saveYear(row: WaterHistoryRow, rawValue: string): Promise<void> {
    return this._trackChange(this._saveYear(row, rawValue));
  }

  public deleteSelectedYears(): Promise<void> {
    return this._trackChange(this._deleteSelectedYears());
  }

  private _trackChange(change: Promise<void>): Promise<void> {
    this._pendingChanges = Promise.all([this._pendingChanges, change]);
    return change;
  }

  private async _saveYear(row: WaterHistoryRow, rawValue: string): Promise<void> {
    const pdlId = this._pdlStore.selectedPdlId();
    const decision = resolveWaterYearSave(row, rawValue);
    if (!pdlId) {
      return;
    }
    if (decision.kind === 'none') {
      this._store.clearSaveFailure(row.annee);
      return;
    }
    if (decision.kind === 'invalid') {
      this._store.markSaveFailed(row.annee);
      this._notification.error({
        description: `Le volume ${row.annee} doit être un nombre positif en ${this.unit()}.`,
      });
      return;
    }

    const result = await this._waterStore.correctYear({
      id: decision.id,
      volume: decision.volume,
    });

    if (result.status === 'success') {
      this._store.markSaved(row.annee);
    } else if (result.status === 'error') {
      this._store.markSaveFailed(row.annee);
      this._notification.error({
        description: `L’enregistrement de la consommation ${row.annee} a échoué.`,
      });
    }
  }

  private async _deleteSelectedYears(): Promise<void> {
    const pdlId = this._pdlStore.selectedPdlId();
    const years = this._store.selectedYears();
    if (!pdlId || years.length === 0 || !this.canDelete()) {
      return;
    }

    const confirmed = await this._modal.open<boolean, ConfirmDeleteEntityData>({
      type: 'open',
      component: ConfirmDeleteEntityComponent,
      title: deleteYearsModalTitle(years.length),
      size: 'small',
      data: { message: deleteYearsModalMessage(years), confirmLabel: 'Supprimer' },
    });
    if (confirmed !== true) {
      return;
    }

    const result = await this._waterStore.deleteYears({ pdlId, annees: years });
    if (result.status === 'success') {
      this._store.clearSelection();
      this._store.markSaved('deletion', ...years);
      this._notification.success({ description: deletedYearsMessage(years.length) });
    } else if (result.status === 'error') {
      this._store.markSaveFailed('deletion');
      this._notification.error({
        description: 'La suppression des consommations a échoué. Veuillez réessayer.',
      });
    }
  }
}
