import type { Mock } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationService } from '@core/navigation/navigation.service';
import { AdminPropositionsStore } from '@domains/admin-propositions/admin-propositions.store';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import { OpStore } from '@domains/op/op.store';
import { ContactFacade } from '@features/contact/contact.facade';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import { NotificationService } from '@shared/components/notification/notification.service';
import { CollectivitesAdherentesFacade } from './collectivites-adherentes.facade';
import { ScenarioCollectivitesAdherentes } from './collectivites-adherentes.scenario';
import { CollectivitesAdherentesStore } from './collectivites-adherentes.store';

const ORGA = 'Saumur Agglomération';
const SUPPORT_URL = 'https://support.example/form';

describe('CollectivitesAdherentesFacade', () => {
  let facade: CollectivitesAdherentesFacade;
  let notifyAdmins: Mock;
  let reloadStatut: Mock;
  let notification: { success: Mock; error: Mock };
  let navigation: { navigate: Mock };
  let openProposeAdmin: Mock;
  let track: Mock;
  const organisme = signal(ORGA);
  const scenario: WritableSignal<ScenarioCollectivitesAdherentes | null> = signal(
    ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN,
  );

  beforeEach(() => {
    notifyAdmins = vi.fn();
    reloadStatut = vi.fn();
    notification = { success: vi.fn(), error: vi.fn() };
    navigation = { navigate: vi.fn() };
    openProposeAdmin = vi.fn();
    track = vi.fn();
    organisme.set(ORGA);
    scenario.set(ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN);

    TestBed.configureTestingModule({
      providers: [
        CollectivitesAdherentesFacade,
        {
          provide: CollectivitesAdherentesStore,
          useValue: {
            scenario,
            isUndeclared: signal(true),
            organisme,
            adminCount: signal(1),
            otherUsersCount: signal(0),
            collectivitesCount: signal(0),
            invitations: signal([]),
            isNotifying: signal(false),
          },
        },
        { provide: DeclarationsPerimetreStore, useValue: { notifyAdmins, reloadStatut } },
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
        { provide: NavigationService, useValue: navigation },
        { provide: ContactFacade, useValue: { getSupportFormUrl: () => SUPPORT_URL } },
        { provide: NotificationService, useValue: notification },
        { provide: ProposerAdministrateurFacade, useValue: { open: openProposeAdmin } },
        { provide: AdminPropositionsStore, useValue: { track } },
      ],
    });
    facade = TestBed.inject(CollectivitesAdherentesFacade);
  });

  describe('notifyAdmins', () => {
    it('shows the singular toaster for one administrator', async () => {
      notifyAdmins.mockResolvedValue({
        status: 'success',
        value: { total: 1, queued: 1 },
      });

      await facade.notifyAdmins();

      expect(notifyAdmins).toHaveBeenCalledWith('op-1');
      expect(notification.success).toHaveBeenCalledWith(
        expect.objectContaining({ label: 'Administrateur notifié' }),
      );
    });

    it('shows the plural toaster using the total sent by the backend', async () => {
      notifyAdmins.mockResolvedValue({
        status: 'success',
        value: { total: 3, queued: 3 },
      });

      await facade.notifyAdmins();

      expect(notification.success).toHaveBeenCalledWith({
        label: 'Administrateurs notifiés',
        description: `Un e-mail a été envoyé à vos 3 administrateurs pour leur demander de déclarer les collectivités adhérentes de ${ORGA}.`,
      });
    });

    it('names the notified OP when another one is selected meanwhile', async () => {
      notifyAdmins.mockImplementation(async () => {
        organisme.set('Autre organisme');
        return { status: 'success', value: { total: 1, queued: 1 } };
      });

      await facade.notifyAdmins();

      expect(notification.success).toHaveBeenCalledWith(
        expect.objectContaining({ description: expect.stringContaining(ORGA) }),
      );
    });

    it('shows an error when the notification fails', async () => {
      notifyAdmins.mockResolvedValue({
        status: 'error',
        error: new HttpErrorResponse({ status: 503 }),
      });

      await facade.notifyAdmins();

      expect(notification.error).toHaveBeenCalledWith({
        description: 'La notification n’a pas pu être envoyée. Merci de réessayer.',
      });
      expect(notification.success).not.toHaveBeenCalled();
    });
  });

  it('exposes whether the member collectivités are still undeclared', () => {
    expect(facade.isUndeclared()).toBe(true);
  });

  it('openDeclaration() opens the declaration flow of the selected OP', () => {
    facade.openDeclaration();

    expect(navigation.navigate).toHaveBeenCalledWith(['configuration-perimetre']);
  });

  it('contactSupport() opens the support form in a new tab', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    facade.contactSupport();

    expect(open).toHaveBeenCalledWith(SUPPORT_URL, '_blank');
    open.mockRestore();
  });

  it('proposeAdmin() opens the shared propose-admin modal', () => {
    facade.proposeAdmin();

    expect(openProposeAdmin).toHaveBeenCalledOnce();
  });

  it('trackInvitations() starts tracking the sent invitations', () => {
    expect(track).not.toHaveBeenCalled();

    facade.trackInvitations();

    expect(track).toHaveBeenCalled();
  });

  it('refresh() reloads the status', () => {
    facade.refresh();

    expect(reloadStatut).toHaveBeenCalled();
  });
});
