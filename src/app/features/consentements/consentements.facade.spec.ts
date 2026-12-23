import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificationService } from '@shared/components/notification/notification.service';

import { defaultPage } from '@core/navigation/default-page';
import { NavigationService } from '@core/navigation/navigation.service';
import { HttpError } from '@core/services/api-base.service';
import {
  CONSENTEMENT_COLLECTE_STATUS,
  ConsentementCollecteResponse,
  DISTRIBUTOR,
} from '@domains/consentements/consentements.models';
import { ConsentementsStore } from '@domains/consentements/consentements.store';
import { OpStore } from '@domains/op/op.store';

import { ConsentementsFacade } from './consentements.facade';
import { ConsentementsFormService } from './form/consentements-form.service';

describe('ConsentementsFacade', () => {
  let facade: ConsentementsFacade;
  let formService: ConsentementsFormService;
  let consentementsStoreMock: { collecte: Mock };
  let notificationMock: { success: Mock; error: Mock };
  let navigationMock: { goTo: Mock };

  const consentementResponse = (
    status: ConsentementCollecteResponse['status'],
  ): ConsentementCollecteResponse => ({
    id: 'consent-1',
    opId: 'op-1',
    provider: DISTRIBUTOR.ENEDIS,
    status,
    grantedById: 'user-1',
    grantedAt: '2026-01-01T00:00:00Z',
    revokedAt: null,
    revokedById: null,
    revokeRequestedById: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  });

  // submitAuthorize() ne retourne pas la promesse de l'action : on laisse les
  // microtâches se vider pour que l'appel API et ses callbacks s'exécutent.
  const flushMicrotasks = async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  };

  const fillValidForm = () => {
    formService.model.set({ declareHolder: true, authorizeScope: true });
  };

  beforeEach(() => {
    consentementsStoreMock = {
      collecte: vi.fn().mockName('ConsentementsStore.collecte'),
    };
    notificationMock = {
      success: vi.fn().mockName('NotificationService.success'),
      error: vi.fn().mockName('NotificationService.error'),
    };
    navigationMock = {
      goTo: vi.fn().mockName('NavigationService.goTo'),
    };

    TestBed.configureTestingModule({
      providers: [
        ConsentementsFacade,
        ConsentementsFormService,
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
        { provide: ConsentementsStore, useValue: consentementsStoreMock },
        { provide: NotificationService, useValue: notificationMock },
        { provide: NavigationService, useValue: navigationMock },
      ],
    });

    formService = TestBed.inject(ConsentementsFormService);
    facade = TestBed.inject(ConsentementsFacade);
  });

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  describe('submitAuthorize', () => {
    it('should send the form payload, notify success and navigate on active status', async () => {
      consentementsStoreMock.collecte.mockResolvedValue({
        status: 'success',
        value: consentementResponse(CONSENTEMENT_COLLECTE_STATUS.ACTIVE),
      });
      fillValidForm();

      facade.submitAuthorize();
      await flushMicrotasks();

      expect(consentementsStoreMock.collecte).toHaveBeenCalledWith({
        distributor: DISTRIBUTOR.ENEDIS,
        consentement: {
          opId: 'op-1',
          privacyNoticeAcknowledged: true,
          dataCollectionAccepted: true,
        },
      });
      expect(notificationMock.success).toHaveBeenCalled();
      expect(navigationMock.goTo).toHaveBeenCalledWith(defaultPage);
      expect(notificationMock.error).not.toHaveBeenCalled();
    });

    it('should notify an error and not navigate when status is not active', async () => {
      consentementsStoreMock.collecte.mockResolvedValue({
        status: 'success',
        value: consentementResponse(CONSENTEMENT_COLLECTE_STATUS.REVOKED),
      });
      fillValidForm();

      facade.submitAuthorize();
      await flushMicrotasks();

      expect(notificationMock.error).toHaveBeenCalled();
      expect(notificationMock.success).not.toHaveBeenCalled();
      expect(navigationMock.goTo).not.toHaveBeenCalled();
    });

    it('should surface the API error message in the notification when an HttpError is thrown', async () => {
      const httpError = {
        status: 409,
        error: {
          message: 'Consentement déjà existant',
          name: 'Conflict',
          status_code: 409,
        },
      } as HttpError;
      consentementsStoreMock.collecte.mockResolvedValue({
        status: 'error',
        error: httpError,
      });
      fillValidForm();

      facade.submitAuthorize();
      await flushMicrotasks();

      expect(notificationMock.error).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Consentement déjà existant' }),
      );
    });

    it('should notify an error without description when a non-HttpError is thrown', async () => {
      consentementsStoreMock.collecte.mockResolvedValue({
        status: 'error',
        error: new Error('boom'),
      });
      fillValidForm();

      facade.submitAuthorize();
      await flushMicrotasks();

      expect(notificationMock.error).toHaveBeenCalledWith(
        expect.objectContaining({ description: undefined }),
      );
    });

    it('should not call the API when the form is invalid', async () => {
      // Les deux cases sont requises et restent à false → formulaire invalide.
      facade.submitAuthorize();
      await flushMicrotasks();

      expect(consentementsStoreMock.collecte).not.toHaveBeenCalled();
    });
  });

  describe('scrollToConditions', () => {
    it('should prevent the default event behaviour', () => {
      const event = {
        preventDefault: vi.fn().mockName('Event.preventDefault'),
        stopPropagation: vi.fn().mockName('Event.stopPropagation'),
      } as unknown as Event;

      facade.scrollToConditions(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(event.stopPropagation).toHaveBeenCalled();
    });
  });
});
