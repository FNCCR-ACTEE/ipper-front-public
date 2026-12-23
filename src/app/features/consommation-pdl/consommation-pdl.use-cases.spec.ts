import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  CONSOMMATION_REASON,
  CONSOMMATION_SOURCE,
  CONSOMMATION_STATUS,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { consommationResponseMock } from '@domains/consommations-pdl/consommations-pdl.mock';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { ModalService } from '@shared/components/modal/modal.service';
import { ConfirmDeleteEntityComponent } from '@shared/modals/confirm-delete-entity/confirm-delete-entity.component';
import { ConsommationCorrectionComponent } from '@shared/modals/consommation-correction/consommation-correction.component';
import { ConsommationModalAction } from '@shared/modals/consommation-creation/consommation-creation-form.types';
import { ConsommationCreationComponent } from '@shared/modals/consommation-creation/consommation-creation.component';
import { ConsommationConflitComponent } from '@shared/modals/consommation-conflit/consommation-conflit.component';
import { ConfirmDeleteManualEntryComponent } from '@shared/modals/confirm-delete-manual-entry/confirm-delete-manual-entry.component';
import { ConsommationPdlUseCases } from './consommation-pdl.use-cases';

describe('ConsommationPdlUseCases', () => {
  let useCases: ConsommationPdlUseCases;
  let modalServiceMock: { open: Mock; close: Mock; data: ReturnType<typeof signal> };
  let notificationMock: { success: Mock; error: Mock };
  let consommationStoreMock: {
    createConsommation: Mock;
    updateConsommation: Mock;
    correctConsommation: Mock;
    resolveConflict: Mock;
    deleteConsommation: Mock;
  };

  const pdl = { id: 'pdl-1' } as PointDeLivraison;
  const consommation = consommationResponseMock({
    id: 'conso-1',
    annee: 2024,
    mois: 3,
    consommation: 120,
    consommationApi: 150,
    apiUpdatedAt: '2024-04-01T00:00:00Z',
  });

  const httpError = (status: number, message = 'message API') => ({
    status,
    error: { message, name: 'Conflict', status_code: status },
  });

  beforeEach(() => {
    modalServiceMock = {
      open: vi.fn().mockName('ModalService.open').mockResolvedValue(undefined),
      close: vi.fn().mockName('ModalService.close'),
      data: signal(undefined),
    };
    notificationMock = {
      success: vi.fn().mockName('NotificationService.success'),
      error: vi.fn().mockName('NotificationService.error'),
    };
    consommationStoreMock = {
      createConsommation: vi.fn().mockResolvedValue(consommation),
      updateConsommation: vi.fn().mockResolvedValue(consommation),
      correctConsommation: vi.fn().mockResolvedValue(consommation),
      resolveConflict: vi.fn().mockResolvedValue(consommation),
      deleteConsommation: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        ConsommationPdlUseCases,
        { provide: ModalService, useValue: modalServiceMock },
        { provide: NotificationService, useValue: notificationMock },
        { provide: PdlConsommationStore, useValue: consommationStoreMock },
      ],
    });

    useCases = TestBed.inject(ConsommationPdlUseCases);
  });

  describe('openCreate', () => {
    it('should open the creation modal prefilled with the previous period', async () => {
      await useCases.openCreate(pdl);

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'open',
          component: ConsommationCreationComponent,
          title: 'Ajouter une consommation',
          size: 'small',
        }),
      );
    });

    it('should leave the store untouched when the modal is dismissed', async () => {
      await useCases.openCreate(pdl);

      expect(consommationStoreMock.createConsommation).not.toHaveBeenCalled();
      expect(notificationMock.success).not.toHaveBeenCalled();
      expect(notificationMock.error).not.toHaveBeenCalled();
    });

    it('should create the consumption then notify the success', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2024, mois: 3, consommation: 120, coutTTC: 42 },
      });

      await useCases.openCreate(pdl);

      expect(consommationStoreMock.createConsommation).toHaveBeenCalledWith({
        pdlId: 'pdl-1',
        annee: 2024,
        mois: 3,
        consommation: 120,
        cout: 42,
      });
      expect(notificationMock.success).toHaveBeenCalledWith({
        description: 'Consommation créée avec succès',
      });
    });

    it('should reopen an empty modal after « Valider et ajouter »', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.ValidateAndAdd,
        data: { annee: 2024, mois: 3, consommation: 120, coutTTC: null },
      });

      await useCases.openCreate(pdl);

      expect(modalServiceMock.open).toHaveBeenCalledTimes(2);
      expect(modalServiceMock.open).toHaveBeenLastCalledWith(
        expect.objectContaining({
          data: {
            periodReadonly: false,
            pcsInput: false,
            consommation: { annee: null, mois: null, consommation: null, coutTTC: null },
          },
        }),
      );
    });

    it('should reopen the modal with the entry and surface the api message on a 409', async () => {
      const saisie = { annee: 2024, mois: 3, consommation: 120, coutTTC: null };
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: saisie,
      });
      consommationStoreMock.createConsommation.mockRejectedValueOnce(
        httpError(409, 'Consommation déjà saisie'),
      );

      await useCases.openCreate(pdl);

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'Consommation déjà saisie',
      });
      expect(modalServiceMock.open).toHaveBeenLastCalledWith(
        expect.objectContaining({
          data: { periodReadonly: false, pcsInput: false, consommation: saisie },
        }),
      );
    });

    it('should ask for kWh PCS on a network gas PDL', async () => {
      const gaz = {
        id: 'pdl-gaz',
        typeEnergie: 'gaz_naturel',
        unit: 'kwh',
      } as PointDeLivraison;

      await useCases.openCreate(gaz);

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ pcsInput: true }),
        }),
      );
    });

    it('should leave the electricity modal unchanged', async () => {
      const electricite = {
        id: 'pdl-elec',
        typeEnergie: 'electricite',
        unit: 'kwh',
      } as PointDeLivraison;

      await useCases.openCreate(electricite);

      expect(modalServiceMock.open.mock.calls[0][0].data.pcsInput).toBe(false);
    });

    it('should notify a generic message and keep the modal closed on any other error', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2024, mois: 3, consommation: 120, coutTTC: null },
      });
      consommationStoreMock.createConsommation.mockRejectedValueOnce(httpError(500));

      await useCases.openCreate(pdl);

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'La création de la consommation a échoué',
      });
      expect(modalServiceMock.open).toHaveBeenCalledTimes(1);
    });
  });

  describe('openEdit', () => {
    it('should prefill the modal with the existing consumption', async () => {
      await useCases.openEdit(consommation, pdl);

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Modifier une consommation',
          data: {
            periodReadonly: true,
            pcsInput: false,
            consommation: { annee: 2024, mois: 3, consommation: 120, coutTTC: null },
          },
        }),
      );
    });

    it('should ask for kWh PCS when editing a network gas consumption', async () => {
      await useCases.openEdit(consommation, {
        id: 'pdl-1',
        typeEnergie: 'gaz_naturel',
        unit: 'kwh',
      });

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Modifier une consommation',
          data: expect.objectContaining({ periodReadonly: true, pcsInput: true }),
        }),
      );
    });

    it('should update the consumption then notify the success', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2024, mois: 4, consommation: 130, coutTTC: null },
      });

      await useCases.openEdit(consommation, pdl);

      expect(consommationStoreMock.updateConsommation).toHaveBeenCalledWith('conso-1', {
        pdlId: 'pdl-1',
        annee: 2024,
        mois: 4,
        consommation: 130,
        cout: null,
      });
      expect(notificationMock.success).toHaveBeenCalledWith({
        description: 'Consommation modifiée avec succès',
      });
    });
  });

  describe('openCreateManualEntry', () => {
    const period = { annee: 2024, mois: 3 };

    it('should open the creation modal on the locked period with an empty value', async () => {
      await useCases.openCreateManualEntry(pdl, period);

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          component: ConsommationCreationComponent,
          title: 'Ajouter une consommation',
          size: 'small',
          data: {
            periodReadonly: true,
            pcsInput: false,
            consommation: { annee: 2024, mois: 3, consommation: null, coutTTC: null },
          },
        }),
      );
    });

    it('should leave the store untouched when the modal is dismissed', async () => {
      await useCases.openCreateManualEntry(pdl, period);

      expect(consommationStoreMock.createConsommation).not.toHaveBeenCalled();
      expect(notificationMock.success).not.toHaveBeenCalled();
      expect(notificationMock.error).not.toHaveBeenCalled();
    });

    it('should create the consommation on the pdl then notify the success', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2024, mois: 3, consommation: 4660, coutTTC: null },
      });

      await useCases.openCreateManualEntry(pdl, period);

      expect(consommationStoreMock.createConsommation).toHaveBeenCalledWith({
        pdlId: 'pdl-1',
        annee: 2024,
        mois: 3,
        consommation: 4660,
        cout: null,
      });
      expect(notificationMock.success).toHaveBeenCalledWith({
        description: 'La consommation de mars 2024 a été enregistrée avec succès',
      });
    });

    it('should accept a zero value', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2024, mois: 3, consommation: 0, coutTTC: null },
      });

      await useCases.openCreateManualEntry(pdl, period);

      expect(consommationStoreMock.createConsommation).toHaveBeenCalledWith(
        expect.objectContaining({ consommation: 0 }),
      );
    });

    it('should keep the period given by the row, not the one echoed by the modal', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2030, mois: 12, consommation: 4660, coutTTC: null },
      });

      await useCases.openCreateManualEntry(pdl, period);

      expect(consommationStoreMock.createConsommation).toHaveBeenCalledWith(
        expect.objectContaining({ annee: 2024, mois: 3 }),
      );
    });

    it('should notify the failure without closing anything else', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2024, mois: 3, consommation: 4660, coutTTC: null },
      });
      consommationStoreMock.createConsommation.mockRejectedValueOnce(httpError(500));

      await useCases.openCreateManualEntry(pdl, period);

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: "L'enregistrement de la consommation a échoué",
      });
      expect(notificationMock.success).not.toHaveBeenCalled();
    });

    it('should surface the backend message when the period is already filled', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2024, mois: 3, consommation: 4660, coutTTC: null },
      });
      consommationStoreMock.createConsommation.mockRejectedValueOnce(httpError(409));

      await useCases.openCreateManualEntry(pdl, period);

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'message API',
      });
    });
  });

  describe('openCreateCorrection', () => {
    it('should open the replacement modal with the telemetered value context', async () => {
      await useCases.openCreateCorrection(consommation, 'kWh', 'Enedis');

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          component: ConsommationCorrectionComponent,
          title: 'Remplacer une valeur Enedis',
          data: {
            periodeLabel: 'mars 2024',
            distributor: 'Enedis',
            valeurApi: 150,
            apiUpdatedAt: '2024-04-01T00:00:00Z',
            unit: 'kWh',
            valeurPrecedente: null,
          },
        }),
      );
    });

    it('should prefill the discarded manual value on a row coming from a resolved conflict', async () => {
      const arbitree = consommationResponseMock({
        consommation: 120,
        consommationApi: 150,
        statut: CONSOMMATION_STATUS.API,
      });

      await useCases.openCreateCorrection(arbitree, 'kWh', 'Enedis');

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ valeurPrecedente: 120 }),
        }),
      );
    });

    it('should prefill nothing on a telemetered row without any manual entry', async () => {
      const telerelevee = consommationResponseMock({
        consommation: null,
        consommationApi: 150,
        statut: CONSOMMATION_STATUS.API,
      });

      await useCases.openCreateCorrection(telerelevee, 'kWh', 'Enedis');

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ valeurPrecedente: null }),
        }),
      );
    });

    it('should replace the value then notify the success', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        consommation: 180,
        reasonKey: CONSOMMATION_REASON.METER_ERROR,
      });

      await useCases.openCreateCorrection(consommation, 'kWh', 'Enedis');

      expect(consommationStoreMock.correctConsommation).toHaveBeenCalledWith('conso-1', {
        consommation: 180,
        sourceRetenue: CONSOMMATION_SOURCE.MANUAL,
        motif: CONSOMMATION_REASON.METER_ERROR,
      });
      expect(notificationMock.success).toHaveBeenCalledWith({
        description: 'La valeur Enedis a été remplacée avec succès',
      });
    });

    it('should surface the api message on a 409', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        consommation: 180,
        reasonKey: CONSOMMATION_REASON.METER_ERROR,
      });
      consommationStoreMock.correctConsommation.mockRejectedValueOnce(
        httpError(409, 'Valeur déjà arbitrée'),
      );

      await useCases.openCreateCorrection(consommation, 'kWh', 'Enedis');

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'Valeur déjà arbitrée',
      });
    });
  });

  describe('openEditCorrection', () => {
    const corrigee = consommationResponseMock({
      id: 'conso-1',
      annee: 2024,
      mois: 3,
      statut: CONSOMMATION_STATUS.MANUAL_CORRECTION,
      consommation: 120,
      cout: 42,
      consommationApi: 150,
      motif: CONSOMMATION_REASON.METER_ERROR,
    });

    it('should open the edit modal prefilled with the current correction, period locked', async () => {
      await useCases.openEditCorrection(corrigee, pdl);

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          component: ConsommationCreationComponent,
          title: 'Modifier une consommation',
          size: 'small',
          data: {
            periodReadonly: true,
            pcsInput: false,
            consommation: { annee: 2024, mois: 3, consommation: 120, coutTTC: 42 },
          },
        }),
      );
    });

    it('should leave the store untouched when the modal is dismissed', async () => {
      await useCases.openEditCorrection(corrigee, pdl);

      expect(consommationStoreMock.correctConsommation).not.toHaveBeenCalled();
      expect(notificationMock.success).not.toHaveBeenCalled();
    });

    it('should patch the sole consumption so the back keeps the motive, then notify', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2024, mois: 3, consommation: 180, coutTTC: 42 },
      });

      await useCases.openEditCorrection(corrigee, pdl);

      expect(consommationStoreMock.correctConsommation).toHaveBeenCalledWith('conso-1', {
        consommation: 180,
      });
      expect(notificationMock.success).toHaveBeenCalledWith({
        description: 'La correction de mars 2024 a été modifiée avec succès',
      });
    });

    it('should surface the api message on a 409', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        action: ConsommationModalAction.Validate,
        data: { annee: 2024, mois: 3, consommation: 180, coutTTC: 42 },
      });
      consommationStoreMock.correctConsommation.mockRejectedValueOnce(
        httpError(409, 'Correction impossible'),
      );

      await useCases.openEditCorrection(corrigee, pdl);

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'Correction impossible',
      });
    });
  });

  describe('restoreApiValue', () => {
    const corrigee = consommationResponseMock({
      id: 'conso-1',
      annee: 2024,
      mois: 3,
      statut: CONSOMMATION_STATUS.MANUAL_CORRECTION,
      consommation: 120,
      consommationApi: 150,
      motif: CONSOMMATION_REASON.METER_ERROR,
    });

    it('should restore straight away, without asking for a confirmation', async () => {
      await useCases.restoreApiValue(corrigee, 'Enedis');

      expect(modalServiceMock.open).not.toHaveBeenCalled();
      expect(consommationStoreMock.resolveConflict).toHaveBeenCalledTimes(1);
    });

    it('should arbitrate for the telemetered value then notify the success', async () => {
      await useCases.restoreApiValue(corrigee, 'Enedis');

      expect(consommationStoreMock.resolveConflict).toHaveBeenCalledWith('conso-1', {
        sourceRetenue: CONSOMMATION_SOURCE.API,
        motif: CONSOMMATION_REASON.TELEMETRY_SELECTED,
      });
      expect(notificationMock.success).toHaveBeenCalledWith({
        description:
          'La valeur Enedis a été rétablie avec succès pour le mois de mars 2024.',
      });
    });

    it('should surface the api message on a 409', async () => {
      consommationStoreMock.resolveConflict.mockRejectedValueOnce(
        httpError(409, 'Rétablissement impossible'),
      );

      await useCases.restoreApiValue(corrigee, 'Enedis');

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'Rétablissement impossible',
      });
    });

    it('should notify a generic message on any other error', async () => {
      consommationStoreMock.resolveConflict.mockRejectedValueOnce(httpError(500));

      await useCases.restoreApiValue(corrigee, 'Enedis');

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'Le rétablissement de la valeur Enedis a échoué',
      });
    });
  });

  describe('openResolveConflict', () => {
    const enConflit = consommationResponseMock({
      id: 'conso-1',
      annee: 2024,
      mois: 3,
      statut: CONSOMMATION_STATUS.CONFLICT,
      consommation: 120,
      consommationApi: 150,
      apiUpdatedAt: '2024-04-01T00:00:00Z',
      saisieAt: '2024-03-20T00:00:00Z',
      conflit: { valeurManuelle: 120, valeurApi: 150 },
    });

    it('should open the arbitration modal with both competing values', async () => {
      await useCases.openResolveConflict(enConflit, 'kWh', 'Enedis');

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          component: ConsommationConflitComponent,
          title: 'Résoudre le conflit : mars 2024',
          data: {
            periodeLabel: 'mars 2024',
            distributor: 'Enedis',
            unit: 'kWh',
            manuelle: { valeur: 120, date: '2024-03-20T00:00:00Z' },
            api: { valeur: 150, date: '2024-04-01T00:00:00Z' },
          },
        }),
      );
    });

    it('should fall back to the row values when the conflict block is missing', async () => {
      await useCases.openResolveConflict(
        { ...enConflit, conflit: null },
        'kWh',
        'Enedis',
      );

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            manuelle: { valeur: 120, date: '2024-03-20T00:00:00Z' },
            api: { valeur: 150, date: '2024-04-01T00:00:00Z' },
          }),
        }),
      );
    });

    it('should leave the store untouched when the modal is dismissed', async () => {
      await useCases.openResolveConflict(enConflit, 'kWh', 'Enedis');

      expect(consommationStoreMock.resolveConflict).not.toHaveBeenCalled();
      expect(notificationMock.success).not.toHaveBeenCalled();
    });

    it('should arbitrate for the manual entry then notify the success', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        sourceRetenue: CONSOMMATION_SOURCE.MANUAL,
      });

      await useCases.openResolveConflict(enConflit, 'kWh', 'Enedis');

      expect(consommationStoreMock.resolveConflict).toHaveBeenCalledWith('conso-1', {
        sourceRetenue: CONSOMMATION_SOURCE.MANUAL,
        motif: CONSOMMATION_REASON.MANUAL_ENTRY_SELECTED,
      });
      expect(notificationMock.success).toHaveBeenCalledWith({
        description: 'Le conflit de mars 2024 a été résolu',
      });
    });

    it('should arbitrate for the telemetered value with its dedicated reason', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        sourceRetenue: CONSOMMATION_SOURCE.API,
      });

      await useCases.openResolveConflict(enConflit, 'kWh', 'Enedis');

      expect(consommationStoreMock.resolveConflict).toHaveBeenCalledWith('conso-1', {
        sourceRetenue: CONSOMMATION_SOURCE.API,
        motif: CONSOMMATION_REASON.TELEMETRY_SELECTED,
      });
    });

    it('should surface the api message on a 409', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        sourceRetenue: CONSOMMATION_SOURCE.API,
      });
      consommationStoreMock.resolveConflict.mockRejectedValueOnce(
        httpError(409, 'Conflit déjà arbitré'),
      );

      await useCases.openResolveConflict(enConflit, 'kWh', 'Enedis');

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'Conflit déjà arbitré',
      });
    });

    it('should notify a generic message on any other error', async () => {
      modalServiceMock.open.mockResolvedValueOnce({
        sourceRetenue: CONSOMMATION_SOURCE.API,
      });
      consommationStoreMock.resolveConflict.mockRejectedValueOnce(httpError(500));

      await useCases.openResolveConflict(enConflit, 'kWh', 'Enedis');

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'La résolution du conflit a échoué',
      });
    });
  });

  describe('openDelete', () => {
    it('should delete nothing until the confirmation is given', async () => {
      await useCases.openDelete('conso-1');

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({ component: ConfirmDeleteEntityComponent }),
      );
      expect(consommationStoreMock.deleteConsommation).not.toHaveBeenCalled();
    });

    it('should delete then notify the success once confirmed', async () => {
      modalServiceMock.open.mockResolvedValueOnce(true);

      await useCases.openDelete('conso-1');

      expect(consommationStoreMock.deleteConsommation).toHaveBeenCalledWith('conso-1');
      expect(notificationMock.success).toHaveBeenCalledWith({
        description: 'La consommation a été supprimée avec succès.',
      });
    });

    it('should notify the error when the deletion fails', async () => {
      modalServiceMock.open.mockResolvedValueOnce(true);
      consommationStoreMock.deleteConsommation.mockRejectedValueOnce(httpError(500));

      await useCases.openDelete('conso-1');

      expect(notificationMock.error).toHaveBeenCalledWith({
        description:
          'Une erreur est survenue lors de la suppression. Veuillez réessayer.',
      });
    });
  });

  describe('openDeleteManualEntry', () => {
    it('should open the confirmation modal with the period of the row', async () => {
      await useCases.openDeleteManualEntry(consommation);

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'open',
          component: ConfirmDeleteManualEntryComponent,
          title: 'Supprimer cette saisie manuelle ?',
          size: 'small',
          data: { periodeLabel: 'Mars 2024' },
        }),
      );
    });

    it('should delete nothing when the modal is closed without confirming', async () => {
      await useCases.openDeleteManualEntry(consommation);

      expect(consommationStoreMock.deleteConsommation).not.toHaveBeenCalled();
      expect(notificationMock.success).not.toHaveBeenCalled();
    });

    it('should delete nothing when the confirmation is declined', async () => {
      modalServiceMock.open.mockResolvedValueOnce(false);

      await useCases.openDeleteManualEntry(consommation);

      expect(consommationStoreMock.deleteConsommation).not.toHaveBeenCalled();
    });

    it('should delete the entry then notify the success once confirmed', async () => {
      modalServiceMock.open.mockResolvedValueOnce(true);

      await useCases.openDeleteManualEntry(consommation);

      expect(consommationStoreMock.deleteConsommation).toHaveBeenCalledWith('conso-1');
      expect(notificationMock.success).toHaveBeenCalledWith({
        description:
          'La donnée de consommation pour Mars 2024 a été supprimée avec succès.',
      });
    });

    it('should notify the error when the deletion fails', async () => {
      modalServiceMock.open.mockResolvedValueOnce(true);
      consommationStoreMock.deleteConsommation.mockRejectedValueOnce(httpError(500));

      await useCases.openDeleteManualEntry(consommation);

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'La suppression de la saisie a échoué',
      });
    });

    it('should surface the API message on a conflict', async () => {
      modalServiceMock.open.mockResolvedValueOnce(true);
      consommationStoreMock.deleteConsommation.mockRejectedValueOnce(httpError(409));

      await useCases.openDeleteManualEntry(consommation);

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'message API',
      });
    });
  });
});
