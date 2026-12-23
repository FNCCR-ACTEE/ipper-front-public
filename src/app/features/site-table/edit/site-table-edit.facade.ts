import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { FieldTree, submit } from '@angular/forms/signals';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ApiBaseService, ApiErrorDetail } from '@core/services/api-base.service';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { SirenLookupService } from '@domains/op/siren-lookup.service';
import { SITE_BATCH_DELETE_MAX } from '@domains/sites/sites.models';
import { SiteStore } from '@domains/sites/sites.store';
import { SiteTableStore } from '@features/site-table/site-table.store';
import { injectModal } from '@shared/components/modal/modal.service';
import { CheckSiteWarningComponent } from '@shared/modals/check-site-warning/check-site-warning.component';
import {
  ConfirmDeleteSitesComponent,
  ConfirmDeleteSitesData,
} from '@shared/modals/confirm-delete-sites/confirm-delete-sites.component';
import {
  CheckSiteWarningData,
  ErrorDetails,
} from '@shared/modals/check-site-warning/check-site-warning.model';
import { getMessageError } from '@shared/tools/error-messages';
import { Tools } from '@shared/tools/tools';
import { SortDirection } from '@shared/types/filter-sort.types';
import {
  CellErrorModalComponent,
  CellErrorModalData,
} from './modals/cell-error/cell-error-modal.component';
import {
  isSirenRowFormField,
  RowFormField,
  RowFormModel,
} from './site-table-edit-form.model';
import { SiteTableEditFormService } from './site-table-edit-form.service';
import {
  normalizeCellValue,
  ROW_FORM_FIELDS,
  sameRowFieldValue,
} from './site-table-edit-form.utils';
import {
  CellInfo,
  CellKey,
  EDIT_TABLE_COLUMNS,
  EDITABLE_FIELD_LABELS,
  SaveState,
  SiteTableMode,
} from './site-table-edit.model';
import { SiteTableEditStore } from './site-table-edit.store';
import { CellPayload, toCellPayload } from './site-table-edit.utils';

const NOTIFIED_BY_INTERCEPTOR_STATUSES = [500, 502, 503, 504];

const SERVER_ERROR_CODES: Partial<Record<string, string>> = {
  SirenNotFoundError: 'ER_033',
};

export const CELL_ERROR_MODAL_TITLE = 'Erreur de saisie';

export const CHECK_SITE_WARNING_MODAL_TITLE = 'Des informations sont manquantes';

export const DELETE_SITES_ERROR_MESSAGE =
  'Une erreur est survenue lors de la suppression. Veuillez réessayer.';

export const deleteSitesModalTitle = (count: number): string =>
  count === 1 ? 'Suppression de 1 site' : `Suppression de ${count} sites`;

export const deletedSitesMessage = (count: number): string =>
  count === 1 ? 'Le site a bien été supprimé' : `${count} sites ont bien été supprimés`;

export const BATIMENTS_LOAD_ERROR_MESSAGE =
  "Les bâtiments n'ont pas pu être chargés. Le tableau est revenu en mode Lecture.";

@Injectable()
export class SiteTableEditFacade {
  private readonly _siteTableStore = inject(SiteTableStore);
  private readonly _editStore = inject(SiteTableEditStore);
  private readonly _notification = inject(NotificationService);
  private readonly _formService = inject(SiteTableEditFormService);
  private readonly _siteStore = inject(SiteStore);
  private readonly _batimentStore = inject(BatimentStore);
  private readonly _sirenLookup = inject(SirenLookupService);
  private readonly _modal = injectModal();
  private readonly _isCellErrorModalOpen = signal(false);
  private _cellErrorModal: Promise<void> | null = null;

  public readonly mode = this._siteTableStore.mode;
  public readonly canWrite = this._siteTableStore.canWrite;
  public readonly canDelete = this._siteTableStore.canDelete;
  public readonly isEditMode = this._siteTableStore.isEditMode;
  public readonly isInlineEditEnabled = this._siteTableStore.isInlineEditEnabled;
  // Le refus sur « Sites non localisés » est porté par le header, qui détient la sélection.
  public readonly canEdit = computed(
    () => this.isInlineEditEnabled() && this._siteTableStore.canWrite(),
  );
  public readonly columns = EDIT_TABLE_COLUMNS;
  public readonly editRows = this._editStore.editRows;
  public readonly isBatimentsLoading = this._editStore.isBatimentsLoading;
  public readonly sortValue = this._siteTableStore.sortValue;
  public readonly sortTogglesActive = this._siteTableStore.sortTogglesActive;
  public readonly saveState = computed<SaveState>(() => {
    if (this._editStore.isSaving()) {
      return 'saving';
    }
    if (this._formService.hasDirtyCell()) {
      return 'dirty';
    }
    return this._editStore.lastSavedAt() ? 'saved' : 'idle';
  });
  public readonly minutesSinceLastSave = this._editStore.minutesSinceLastSave;
  public readonly focusRequest = this._editStore.focusRequest;
  public readonly isCellErrorModalOpen = this._isCellErrorModalOpen.asReadonly();
  public readonly showBanner = this._editStore.showBanner;
  public readonly showEditTable = this._editStore.showEditTable;
  public readonly selectedSitesCount = this._editStore.selectedSitesCount;
  public readonly adresseRowId = this._editStore.adresseRowId;
  public readonly adresseOptions = this._editStore.adresseOptions;
  public readonly adresseSuggestionsEmpty = this._editStore.adresseSuggestionsEmpty;
  public readonly tooManySelectedSites = computed(
    () => this._editStore.selectedSitesCount() > SITE_BATCH_DELETE_MAX,
  );

  constructor() {
    effect(() => {
      const error = this._editStore.batimentsLoadError();
      if (error && this.isEditMode()) {
        untracked(() => this._leaveEditModeOnLoadError(error));
      }
    });
  }

  public setMode(mode: SiteTableMode): void {
    if (mode === 'edition') {
      this.enterEditMode();
    } else {
      void this.exitEditMode();
    }
  }

  public enterEditMode(): void {
    if (this.isEditMode() || !this.canEdit()) {
      return;
    }
    this._siteTableStore.enterEditMode();
  }

  public async exitEditMode(): Promise<boolean> {
    if (!this.isEditMode()) {
      return true;
    }
    if (this._formService.hasPendingCell()) {
      await this._formService.whenFormSettled();
      return this.exitEditMode();
    }
    const invalidCell = this._formService.invalidCell();
    if (invalidCell) {
      void this._openCellErrorModal(invalidCell);
      return false;
    }
    this._leaveEditMode();
    return true;
  }

  public setSorting(sort: { active: string | null; direction: 'asc' | 'desc' }): void {
    if (sort.active === null) {
      this._siteTableStore.deleteSorting();
    } else {
      this._siteTableStore.setSorting({
        active: sort.active,
        direction: sort.direction as SortDirection,
      });
    }
  }

  public rowField<F extends RowFormField>(
    rowId: string,
    field: F,
  ): FieldTree<RowFormModel[F]> | undefined {
    return this._formService.rowField(rowId, field);
  }

  public cellInfo({ rowId, field }: CellKey): CellInfo | undefined {
    if (!isSirenRowFormField(field)) {
      return undefined;
    }
    const state = this._formService.rowField(rowId, field)?.();
    if (!state?.dirty() || state.pending() || !state.valid()) {
      return undefined;
    }
    const organisme = this._sirenLookup.resolved(state.value());
    return organisme
      ? { title: organisme.nom, detail: `SIREN ${Tools.formatSiren(state.value())}` }
      : undefined;
  }

  public async onCellFocusOut(cellKey: CellKey): Promise<void> {
    await this._formService.whenSettled(cellKey);
    const field = this._formService.rowField(cellKey.rowId, cellKey.field);
    if (!field) {
      return;
    }
    if (field().invalid() && field().dirty()) {
      await this._openCellErrorModal(cellKey);
      return;
    }
    await this.saveCell(cellKey);
  }

  public releaseRow(rowId: string): void {
    this._formService.releaseRow(rowId);
  }

  public async saveCell(cellKey: CellKey): Promise<void> {
    await this._formService.whenSettled(cellKey);
    const field = this._formService.rowField(cellKey.rowId, cellKey.field);
    const entityValue = this._formService.entityValue(cellKey);
    if (!field || entityValue === undefined) {
      return;
    }
    const value = normalizeCellValue(cellKey.field, field().value());
    if (sameRowFieldValue(cellKey.field, value, entityValue)) {
      field().value.set(value);
      field().reset();
      return;
    }
    field().value.set(value);
    const payload = toCellPayload(cellKey, value);
    await submit(field, {
      action: async () =>
        this._handleSaveResult(cellKey, payload, await this._update(cellKey, payload)),
    });
  }

  public revertCell(cellKey: CellKey): void {
    this._formService.revertField(cellKey);
  }

  public requestFocus(cellKey: CellKey): void {
    this._editStore.requestFocus(cellKey);
  }

  public consumeFocusRequest(): void {
    this._editStore.consumeFocusRequest();
  }

  public activateAdresseRow(rowId: string): void {
    this._editStore.activateAdresseRow(rowId);
  }

  public async verifierSite(siteId: string): Promise<void> {
    const result = await this._siteStore.verifier(siteId);
    if (result.status === 'success') {
      this._editStore.markSaved();
      return;
    }
    if (result.status !== 'error') {
      return;
    }
    if (ApiBaseService.isHttpError<ErrorDetails>(result.error, 422)) {
      void this._modal.open<void, CheckSiteWarningData>({
        component: CheckSiteWarningComponent,
        type: 'open',
        size: 'small',
        title: CHECK_SITE_WARNING_MODAL_TITLE,
        data: { details: result.error.error, ctaLabel: "J'ai compris" },
      });
      return;
    }
    this._notifyError(result.error, getMessageError('ER_001'));
  }

  public isSiteSelected(siteId: string): boolean {
    return this._editStore.selectedSiteIdSet().has(siteId);
  }

  public toggleSiteSelection(siteId: string): void {
    this._editStore.toggleSiteSelection(siteId);
  }

  public async deleteSelectedSites(): Promise<void> {
    const siteIds = [...this._editStore.selectedSiteIdSet()];
    if (siteIds.length === 0 || this.tooManySelectedSites()) {
      return;
    }
    const siteEntities = this._siteStore.entityMap();
    const siteNames = new Map(siteIds.map((id) => [id, siteEntities[id]?.nom ?? '']));

    const confirmed = await this._modal.open<boolean, ConfirmDeleteSitesData>({
      type: 'open',
      component: ConfirmDeleteSitesComponent,
      title: deleteSitesModalTitle(siteIds.length),
      data: { count: siteIds.length, hasPdl: this._editStore.selectedSitesHavePdl() },
    });
    if (!confirmed) {
      return;
    }

    const result = await this._siteStore.batchDeleteSites(siteIds);
    if (result.status === 'error') {
      this._notifyError(result.error, DELETE_SITES_ERROR_MESSAGE);
      return;
    }
    if (result.status !== 'success') {
      return;
    }
    const { sitesSupprimes, resultats } = result.value;
    if (sitesSupprimes > 0) {
      this._notification.success({ description: deletedSitesMessage(sitesSupprimes) });
    }
    for (const { siteId, statut, raison } of resultats) {
      if (statut === 'failure') {
        this._notification.error({
          label: siteNames.get(siteId),
          description: raison ?? DELETE_SITES_ERROR_MESSAGE,
        });
      }
    }
    this._editStore.clearSelection();
  }

  private _update(
    cellKey: CellKey,
    payload: CellPayload,
  ): Promise<MutationResult<unknown>> {
    return this._formService.rowKind(cellKey.rowId) === 'batiment'
      ? this._batimentStore.update(payload)
      : this._siteStore.update(payload);
  }

  private _handleSaveResult(
    cellKey: CellKey,
    payload: CellPayload,
    result: MutationResult<unknown>,
  ) {
    if (result.status === 'success') {
      this._formService.rowField(cellKey.rowId, cellKey.field)?.().reset();
      this._revertCoupledFields(cellKey, payload);
      this._editStore.markSaved();
      return undefined;
    }
    if (result.status === 'aborted') {
      return undefined;
    }
    if (ApiBaseService.isHttpError<ApiErrorDetail>(result.error, 422)) {
      return [{ kind: 'server', message: this._serverErrorMessage(result.error.error) }];
    }
    this.revertCell(cellKey);
    this._notifyError(result.error, getMessageError('ER_001'));
    return undefined;
  }

  private _serverErrorMessage(detail: ApiErrorDetail | null | undefined): string {
    const code = detail?.name ? SERVER_ERROR_CODES[detail.name] : undefined;
    if (code) {
      return getMessageError(code);
    }
    return detail?.message ?? getMessageError('ER_001');
  }

  private _revertCoupledFields(cellKey: CellKey, payload: CellPayload): void {
    for (const field of ROW_FORM_FIELDS) {
      if (field !== cellKey.field && field in payload) {
        this._formService.revertField({ rowId: cellKey.rowId, field });
      }
    }
  }

  private _openCellErrorModal(cellKey: CellKey): Promise<void> {
    if (this._cellErrorModal) {
      return this._cellErrorModal;
    }
    this._isCellErrorModalOpen.set(true);
    this._cellErrorModal = this._modal
      .open<void, CellErrorModalData>({
        type: 'open',
        component: CellErrorModalComponent,
        title: CELL_ERROR_MODAL_TITLE,
        hideCloseButton: true,
        data: { fieldLabel: EDITABLE_FIELD_LABELS[cellKey.field] },
      })
      .then(() => undefined)
      .finally(() => {
        this._cellErrorModal = null;
        this._isCellErrorModalOpen.set(false);
        this._editStore.requestFocus(cellKey);
      });
    return this._cellErrorModal;
  }

  private _leaveEditMode(): void {
    this._siteTableStore.exitEditMode();
    this._editStore.reset();
    this._formService.reset();
  }

  private _leaveEditModeOnLoadError(error: Error): void {
    this._leaveEditMode();
    this._notifyError(error, BATIMENTS_LOAD_ERROR_MESSAGE);
  }

  private _notifyError(error: unknown, description: string): void {
    const notifiedByInterceptor =
      ApiBaseService.isHttpError(error) &&
      NOTIFIED_BY_INTERCEPTOR_STATUSES.includes(error.status);
    if (!notifiedByInterceptor) {
      this._notification.error({ description });
    }
  }
}
