import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ProposeAdminOutcome,
  ProposeAdminStatus,
} from '@domains/admin-propositions/admin-propositions.models';
import { AdminPropositionsStore } from '@domains/admin-propositions/admin-propositions.store';
import { ProposeAdminUseCase } from '@domains/admin-propositions/use-cases/propose-admin.usecase';
import { OpStore } from '@domains/op/op.store';
import { ModalService } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ProposerAdministrateurFacade } from './proposer-administrateur.facade';
import { ProposerAdministrateurModalComponent } from './ui/proposer-administrateur-modal/proposer-administrateur-modal.component';

const OP_ID = '219400012';
const ORGANISME = 'Saumur Agglomération';

describe('ProposerAdministrateurFacade', () => {
  let facade: ProposerAdministrateurFacade;
  let modal: ModalService;
  let proposeAdmin: Mock;
  let notificationMock: { success: Mock; error: Mock };
  let selectedOpId: ReturnType<typeof signal<string | null>>;

  function outcome(status: ProposeAdminStatus, ...emails: string[]): ProposeAdminOutcome {
    return { status, emails } as ProposeAdminOutcome;
  }

  beforeEach(() => {
    proposeAdmin = vi.fn().mockName('ProposeAdminUseCase.execute');
    notificationMock = { success: vi.fn(), error: vi.fn() };
    selectedOpId = signal<string | null>(OP_ID);

    TestBed.configureTestingModule({
      providers: [
        ProposerAdministrateurFacade,
        {
          provide: OpStore,
          useValue: { selectedOpId, selectedOpData: signal({ nom: ORGANISME }) },
        },
        { provide: ProposeAdminUseCase, useValue: { execute: proposeAdmin } },
        {
          provide: AdminPropositionsStore,
          useValue: { proposeAdminIsPending: signal(false) },
        },
        { provide: NotificationService, useValue: notificationMock },
      ],
    });
    facade = TestBed.inject(ProposerAdministrateurFacade);
    modal = TestBed.inject(ModalService);
    vi.spyOn(modal, 'open');
    vi.spyOn(modal, 'close');
  });

  it('should open the modal for the selected organisme', () => {
    void facade.open();

    expect(modal.open).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'open',
        component: ProposerAdministrateurModalComponent,
        hideCloseButton: true,
        size: 'small',
      }),
    );
    expect(facade.organisme()).toBe(ORGANISME);
    expect(facade.emails()).toEqual([]);
    expect(facade.submitError()).toBeNull();
  });

  it('should not open the modal without a selected organisme', async () => {
    selectedOpId.set(null);

    await facade.open();

    expect(modal.open).not.toHaveBeenCalled();
  });

  it('should close the modal without sending anything on cancel', async () => {
    const opened = facade.open();

    facade.cancel();
    await opened;

    expect(proposeAdmin).not.toHaveBeenCalled();
    expect(facade.organisme()).toBe('');
  });

  it('should close the modal and notify on success', async () => {
    proposeAdmin.mockResolvedValue(
      outcome(ProposeAdminStatus.SENT, 'maire@commune.fr', 'dgs@commune.fr'),
    );
    void facade.open();

    await facade.submit(['maire@commune.fr', 'dgs@commune.fr']);

    expect(proposeAdmin).toHaveBeenCalledWith({
      opId: OP_ID,
      emails: ['maire@commune.fr', 'dgs@commune.fr'],
    });
    expect(modal.close).toHaveBeenCalledOnce();
    expect(notificationMock.success).toHaveBeenCalledWith({
      label: '2 invitations envoyées',
      description: `Les personnes invitées ont reçu un e-mail pour devenir administrateur de ${ORGANISME}.`,
    });
    expect(facade.submitError()).toBeNull();
  });

  it('should keep only the failed addresses and show a message on partial failure', async () => {
    proposeAdmin.mockResolvedValue(
      outcome(ProposeAdminStatus.PARTIALLY_FAILED, 'dgs@commune.fr'),
    );
    void facade.open();

    await facade.submit(['maire@commune.fr', 'dgs@commune.fr']);

    expect(facade.emails()).toEqual(['dgs@commune.fr']);
    expect(facade.submitError()).toBe(
      'L’invitation n’a pas pu être envoyée à dgs@commune.fr. Merci de réessayer.',
    );
    expect(modal.close).not.toHaveBeenCalled();
    expect(notificationMock.success).not.toHaveBeenCalled();
  });

  it.each([
    [
      ProposeAdminStatus.FAILED,
      'Les invitations n’ont pas pu être envoyées. Merci de réessayer.',
    ],
    [
      ProposeAdminStatus.REJECTED,
      'Les invitations n’ont pas pu être envoyées. Vérifiez les adresses saisies.',
    ],
    [
      ProposeAdminStatus.ADMINISTRATOR_FOUND,
      `${ORGANISME} a désormais un administrateur : l’invitation n’est plus nécessaire.`,
    ],
  ])('should keep the field and show a message when %s', async (status, message) => {
    const emails = ['maire@commune.fr', 'dgs@commune.fr'];
    proposeAdmin.mockResolvedValue(outcome(status, ...emails));
    void facade.open();

    await facade.submit(emails);

    expect(facade.emails()).toEqual([]);
    expect(facade.submitError()).toBe(message);
    expect(modal.close).not.toHaveBeenCalled();
    expect(notificationMock.error).not.toHaveBeenCalled();
  });

  it('should stay silent when the send is aborted', async () => {
    proposeAdmin.mockResolvedValue(
      outcome(ProposeAdminStatus.ABORTED, 'maire@commune.fr'),
    );
    void facade.open();

    await facade.submit(['maire@commune.fr']);

    expect(facade.submitError()).toBeNull();
    expect(modal.close).not.toHaveBeenCalled();
    expect(notificationMock.success).not.toHaveBeenCalled();
  });

  it('should reset the previous state when the modal is opened again', async () => {
    proposeAdmin.mockResolvedValue(
      outcome(ProposeAdminStatus.PARTIALLY_FAILED, 'maire@commune.fr'),
    );
    void facade.open();
    await facade.submit(['maire@commune.fr']);
    expect(facade.emails()).toEqual(['maire@commune.fr']);
    facade.cancel();

    void facade.open();

    expect(facade.emails()).toEqual([]);
    expect(facade.submitError()).toBeNull();
  });

  describe('when the modal is dismissed during the send', () => {
    let respond: (response: ProposeAdminOutcome) => void;
    let submission: Promise<void>;

    beforeEach(async () => {
      proposeAdmin.mockReturnValue(new Promise((resolve) => (respond = resolve)));
      const opened = facade.open();
      submission = facade.submit(['maire@commune.fr', 'dgs@commune.fr']);
      modal.close();
      await opened;
      vi.mocked(modal.close).mockClear();
    });

    it('should notify the success without answering another modal', async () => {
      let isOtherModalAnswered = false;
      void modal
        .open({ type: 'open', component: ProposerAdministrateurModalComponent })
        .then(() => (isOtherModalAnswered = true));

      respond(outcome(ProposeAdminStatus.SENT, 'maire@commune.fr', 'dgs@commune.fr'));
      await submission;

      expect(modal.close).not.toHaveBeenCalled();
      expect(isOtherModalAnswered).toBe(false);
      expect(notificationMock.success).toHaveBeenCalledOnce();
    });

    it('should not alter the modal opened for another organisme', async () => {
      selectedOpId.set('219400028');
      void facade.open();

      respond(outcome(ProposeAdminStatus.PARTIALLY_FAILED, 'dgs@commune.fr'));
      await submission;

      expect(facade.emails()).toEqual([]);
      expect(facade.submitError()).toBeNull();
      expect(notificationMock.error).toHaveBeenCalledWith({
        description:
          'L’invitation n’a pas pu être envoyée à dgs@commune.fr. Merci de réessayer.',
      });
    });

    it('should notify the failure', async () => {
      respond(outcome(ProposeAdminStatus.FAILED, 'maire@commune.fr', 'dgs@commune.fr'));
      await submission;

      expect(notificationMock.error).toHaveBeenCalledWith({
        description: 'Les invitations n’ont pas pu être envoyées. Merci de réessayer.',
      });
    });
  });
});
