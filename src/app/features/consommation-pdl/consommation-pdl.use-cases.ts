import { inject, Injectable } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ApiBaseService, ApiErrorDetail } from '@core/services/api-base.service';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import {
  CONSOMMATION_SOURCE,
  ConsommationResponse,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { RESOLUTION_REASON } from '@domains/consommations-pdl/consommation-reasons';
import {
  CONSOMMATION_FORM_DATA_EMPTY,
  consommationFormPrefill,
  ConsommationPeriod,
  defaultCreatePrefill,
  previousCorrectionValue,
} from '@domains/consommations-pdl/consommations-pdl.utils';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { injectModal } from '@shared/components/modal/modal.service';
import {
  ConfirmDeleteEntityComponent,
  ConfirmDeleteEntityData,
} from '@shared/modals/confirm-delete-entity/confirm-delete-entity.component';
import {
  ConsommationCorrectionModalInput,
  ConsommationCorrectionModalOutput,
} from '@shared/modals/consommation-correction/consommation-correction-form.types';
import { ConsommationCorrectionComponent } from '@shared/modals/consommation-correction/consommation-correction.component';
import {
  ConsommationFormData,
  ConsommationModalAction,
  ConsommationModalInput,
  ConsommationModalOutput,
} from '@shared/modals/consommation-creation/consommation-creation-form.types';
import { ConsommationCreationComponent } from '@shared/modals/consommation-creation/consommation-creation.component';
import {
  ConfirmDeleteManualEntryComponent,
  ConfirmDeleteManualEntryData,
} from '@shared/modals/confirm-delete-manual-entry/confirm-delete-manual-entry.component';
import { ConsommationConflitComponent } from '@shared/modals/consommation-conflit/consommation-conflit.component';
import {
  ConsommationConflitModalInput,
  ConsommationConflitModalOutput,
} from '@shared/modals/consommation-conflit/consommation-conflit.types';
import { ConsommationUtils } from '@shared/tools/consommation-pdl.utils';
import { isGazPcsInput } from '@shared/tools/kwh-equivalence.utils';
import { formatPeriodLabel } from '@shared/tools/tools';

function creationModalInput(
  periodReadonly: boolean,
  consommation: ConsommationFormData,
  pdl: Pick<PointDeLivraison, 'typeEnergie' | 'unit'>,
): ConsommationModalInput {
  return {
    periodReadonly,
    consommation,
    pcsInput: isGazPcsInput(pdl.typeEnergie, pdl.unit),
  };
}

@Injectable()
export class ConsommationPdlUseCases {
  private readonly _consommationStore = inject(PdlConsommationStore);
  private readonly _modal = injectModal();
  private readonly _notification = inject(NotificationService);

  public async openCreate(
    pdl: PointDeLivraison,
    prefill: ConsommationFormData = defaultCreatePrefill(),
  ): Promise<void> {
    const output = await this._modal.open<
      ConsommationModalOutput,
      ConsommationModalInput
    >({
      type: 'open',
      component: ConsommationCreationComponent,
      title: 'Ajouter une consommation',
      size: 'small',
      data: creationModalInput(false, prefill, pdl),
    });
    if (!output) {
      return;
    }

    try {
      await this._consommationStore.createConsommation({
        pdlId: pdl.id!,
        annee: output.data.annee!,
        mois: output.data.mois!,
        consommation: output.data.consommation!,
        cout: output.data.coutTTC ?? null,
      });
      this._notification.success({ description: 'Consommation créée avec succès' });
      if (output.action === ConsommationModalAction.ValidateAndAdd) {
        await this.openCreate(pdl, CONSOMMATION_FORM_DATA_EMPTY);
      }
    } catch (err) {
      this._notification.error({
        description: this.errorDescription(
          err,
          'La création de la consommation a échoué',
        ),
      });
      if (ApiBaseService.isHttpError(err, 409)) {
        await this.openCreate(pdl, output.data);
      }
    }
  }

  public async openEdit(
    consommation: ConsommationResponse,
    pdl: Pick<PointDeLivraison, 'id' | 'typeEnergie' | 'unit'>,
  ): Promise<void> {
    const output = await this._modal.open<
      ConsommationModalOutput,
      ConsommationModalInput
    >({
      type: 'open',
      component: ConsommationCreationComponent,
      title: 'Modifier une consommation',
      size: 'small',
      data: creationModalInput(true, consommationFormPrefill(consommation), pdl),
    });
    if (!output) {
      return;
    }

    try {
      await this._consommationStore.updateConsommation(consommation.id, {
        pdlId: pdl.id!,
        annee: output.data.annee!,
        mois: output.data.mois!,
        consommation: output.data.consommation!,
        cout: output.data.coutTTC ?? null,
      });
      this._notification.success({ description: 'Consommation modifiée avec succès' });
    } catch (err) {
      this._notification.error({
        description: this.errorDescription(
          err,
          'La modification de la consommation a échoué',
        ),
      });
    }
  }

  public async openCreateManualEntry(
    pdl: Pick<PointDeLivraison, 'id' | 'typeEnergie' | 'unit'>,
    { annee, mois }: ConsommationPeriod,
  ): Promise<void> {
    const periodLabel = formatPeriodLabel(annee, mois);

    const output = await this._modal.open<
      ConsommationModalOutput,
      ConsommationModalInput
    >({
      type: 'open',
      component: ConsommationCreationComponent,
      title: 'Ajouter une consommation',
      size: 'small',
      data: creationModalInput(
        true,
        { annee, mois, consommation: null, coutTTC: null },
        pdl,
      ),
    });
    if (!output) {
      return;
    }

    try {
      await this._consommationStore.createConsommation({
        pdlId: pdl.id!,
        annee,
        mois,
        consommation: output.data.consommation!,
        cout: output.data.coutTTC ?? null,
      });
      this._notification.success({
        description: `La consommation de ${periodLabel} a été enregistrée avec succès`,
      });
    } catch (err) {
      this._notification.error({
        description: this.errorDescription(
          err,
          "L'enregistrement de la consommation a échoué",
        ),
      });
    }
  }

  public async openCreateCorrection(
    consommation: ConsommationResponse,
    unit: string,
    distributor: string,
  ): Promise<void> {
    const output = await this._modal.open<
      ConsommationCorrectionModalOutput,
      ConsommationCorrectionModalInput
    >({
      type: 'open',
      component: ConsommationCorrectionComponent,
      title: `Remplacer une valeur ${distributor}`,
      size: 'small',
      data: {
        periodeLabel: formatPeriodLabel(consommation.annee, consommation.mois),
        distributor,
        valeurApi: consommation.consommationApi,
        apiUpdatedAt: consommation.apiUpdatedAt,
        unit,
        valeurPrecedente: previousCorrectionValue(consommation),
      },
    });
    if (!output) {
      return;
    }

    try {
      await this._consommationStore.correctConsommation(consommation.id, {
        consommation: output.consommation,
        sourceRetenue: CONSOMMATION_SOURCE.MANUAL,
        motif: output.reasonKey,
      });
      this._notification.success({
        description: `La valeur ${distributor} a été remplacée avec succès`,
      });
    } catch (err) {
      this._notification.error({
        description: this.errorDescription(err, 'Le remplacement de la valeur a échoué'),
      });
    }
  }

  public async openEditCorrection(
    consommation: ConsommationResponse,
    pdl: Pick<PointDeLivraison, 'typeEnergie' | 'unit'>,
  ): Promise<void> {
    const periodLabel = formatPeriodLabel(consommation.annee, consommation.mois);

    const output = await this._modal.open<
      ConsommationModalOutput,
      ConsommationModalInput
    >({
      type: 'open',
      component: ConsommationCreationComponent,
      title: 'Modifier une consommation',
      size: 'small',
      data: creationModalInput(true, consommationFormPrefill(consommation), pdl),
    });
    if (!output) {
      return;
    }

    try {
      await this._consommationStore.correctConsommation(consommation.id, {
        consommation: output.data.consommation!,
      });
      this._notification.success({
        description: `La correction de ${periodLabel} a été modifiée avec succès`,
      });
    } catch (err) {
      this._notification.error({
        description: this.errorDescription(
          err,
          'La modification de la correction a échoué',
        ),
      });
    }
  }

  public async restoreApiValue(
    consommation: ConsommationResponse,
    distributor: string,
  ): Promise<void> {
    const periodLabel = formatPeriodLabel(consommation.annee, consommation.mois);

    try {
      await this._consommationStore.resolveConflict(consommation.id, {
        sourceRetenue: CONSOMMATION_SOURCE.API,
        motif: RESOLUTION_REASON[CONSOMMATION_SOURCE.API],
      });
      this._notification.success({
        description: `La valeur ${distributor} a été rétablie avec succès pour le mois de ${periodLabel}.`,
      });
    } catch (err) {
      this._notification.error({
        description: this.errorDescription(
          err,
          `Le rétablissement de la valeur ${distributor} a échoué`,
        ),
      });
    }
  }

  public async openDeleteManualEntry(consommation: ConsommationResponse): Promise<void> {
    const periodLabel = `${ConsommationUtils.getMonthLabel(consommation.mois)} ${consommation.annee}`;

    const confirmed = await this._modal.open<boolean, ConfirmDeleteManualEntryData>({
      type: 'open',
      component: ConfirmDeleteManualEntryComponent,
      title: 'Supprimer cette saisie manuelle ?',
      size: 'small',
      data: { periodeLabel: periodLabel },
    });
    if (confirmed !== true) {
      return;
    }

    try {
      await this._consommationStore.deleteConsommation(consommation.id);
      this._notification.success({
        description: `La donnée de consommation pour ${periodLabel} a été supprimée avec succès.`,
      });
    } catch (err) {
      this._notification.error({
        description: this.errorDescription(err, 'La suppression de la saisie a échoué'),
      });
    }
  }

  public async openResolveConflict(
    consommation: ConsommationResponse,
    unit: string,
    distributor: string,
  ): Promise<void> {
    const periodLabel = formatPeriodLabel(consommation.annee, consommation.mois);

    const output = await this._modal.open<
      ConsommationConflitModalOutput,
      ConsommationConflitModalInput
    >({
      type: 'open',
      component: ConsommationConflitComponent,
      title: `Résoudre le conflit : ${periodLabel}`,
      size: 'small',
      data: {
        periodeLabel: periodLabel,
        distributor,
        unit,
        manuelle: {
          valeur: consommation.conflit?.valeurManuelle ?? consommation.consommation,
          date: consommation.saisieAt,
        },
        api: {
          valeur: consommation.conflit?.valeurApi ?? consommation.consommationApi,
          date: consommation.apiUpdatedAt,
        },
      },
    });
    if (!output) {
      return;
    }

    try {
      await this._consommationStore.resolveConflict(consommation.id, {
        sourceRetenue: output.sourceRetenue,
        motif: RESOLUTION_REASON[output.sourceRetenue],
      });
      this._notification.success({
        description: `Le conflit de ${periodLabel} a été résolu`,
      });
    } catch (err) {
      this._notification.error({
        description: this.errorDescription(err, 'La résolution du conflit a échoué'),
      });
    }
  }

  public async openDelete(consommationId: string): Promise<void> {
    const confirmed = await this._modal.open<boolean, ConfirmDeleteEntityData>({
      type: 'open',
      component: ConfirmDeleteEntityComponent,
      title: 'Supprimer la consommation',
      size: 'small',
      data: {
        message:
          'Êtes-vous sûr(e) de vouloir supprimer cette consommation ? Cette action est irréversible.',
      },
    });
    if (confirmed !== true) {
      return;
    }

    try {
      await this._consommationStore.deleteConsommation(consommationId);
      this._notification.success({
        description: 'La consommation a été supprimée avec succès.',
      });
    } catch {
      this._notification.error({
        description:
          'Une erreur est survenue lors de la suppression. Veuillez réessayer.',
      });
    }
  }

  private errorDescription(err: unknown, fallback: string): string {
    return ApiBaseService.isHttpError<ApiErrorDetail>(err, 409)
      ? err.error.message
      : fallback;
  }
}
