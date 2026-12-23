import { inject, Injectable } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ApiBaseService, ApiErrorDetail } from '@core/services/api-base.service';
import { AdminDeclarationsOpEnfantsStore } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.store';
import {
  DECLARATION_FICHIER_EXTENSIONS,
  ImportHorsPlateformeResponse,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { ImportHorsPlateformeFormService } from '@domains/admin/declarations-op-enfants/form/import-hors-plateforme-form.service';
import { AdminImportHorsPlateformeStore } from './admin-import-hors-plateforme.store';

const IMPORT_ERROR_LABEL = "L'import du fichier a échoué.";

/**
 * Facade de l'import hors plateforme (IS-2005) : un superadmin importe, pour
 * le compte d'un OP, le fichier de SIREN reçu par email. Les SIREN retenus
 * remplacent tout le périmètre de l'OP.
 */
@Injectable()
export class AdminImportHorsPlateformeFacade {
  private readonly _store = inject(AdminImportHorsPlateformeStore);
  private readonly _declarationsStore = inject(AdminDeclarationsOpEnfantsStore);
  private readonly _formService = inject(ImportHorsPlateformeFormService);
  private readonly _notification = inject(NotificationService);

  /** Soumission déclarée avec le formulaire : `FormRoot` la déclenche au submit natif. */
  readonly form = this._formService.createForm({
    action: async () => {
      const payload = this._formService.getPayload();
      if (!payload) return;

      const response = await this._declarationsStore.importHorsPlateforme(payload);
      if (response.status === 'success') {
        this._notifySuccess(response.value);
        this._resetForm();
      } else if (response.status === 'error') {
        this._notification.error({
          label: IMPORT_ERROR_LABEL,
          description: this._errorDescription(response.error),
        });
      }
    },
  });
  readonly acceptedExtensions = DECLARATION_FICHIER_EXTENSIONS.join(',');

  readonly isImporting = this._store.isImporting;
  readonly declaration = this._store.declaration;
  readonly controle = this._store.controle;
  readonly opLabel = this._store.opLabel;
  readonly lignesRetenuesRows = this._store.lignesRetenuesRows;
  readonly lignesIgnoreesRows = this._store.lignesIgnoreesRows;
  readonly doublons = this._store.doublons;

  removeFile(): void {
    this._formService.clearFiles();
  }

  newImport(): void {
    this._declarationsStore.clearLastImport();
    this._resetForm();
  }

  private _resetForm(): void {
    this._formService.reset();
    this.form().reset();
  }

  private _notifySuccess({ declaration, controle }: ImportHorsPlateformeResponse): void {
    const count = controle.nbLignesRetenues;
    this._notification.success({
      label: 'Import réalisé',
      description: `Le périmètre de ${this.opLabel() || declaration.opId} a été remplacé par ${count} collectivité${count > 1 ? 's' : ''}.`,
    });
  }

  /**
   * Les erreurs métier du back (404, 413, 415, 422 fichier illisible ou sans
   * collectivité connue) portent un message en français ; les 422 de
   * validation de champ n'en ont pas et retombent sur le libellé générique.
   */
  private _errorDescription(error: unknown): string | undefined {
    if (ApiBaseService.isHttpError<ApiErrorDetail>(error, 403)) {
      return "Vous n'avez pas les droits pour réaliser cet import.";
    }
    if (ApiBaseService.isHttpError<ApiErrorDetail>(error)) {
      const message = error.error?.message;
      return typeof message === 'string' && message ? message : undefined;
    }
    return undefined;
  }
}
