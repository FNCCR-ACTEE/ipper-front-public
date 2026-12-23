import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  InviteColleaguesOutcome,
  InviteColleaguesStatus,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { InviteColleaguesUseCase } from '@domains/authentication/use-cases/invite-colleagues.usecase';
import { OpStore } from '@domains/op/op.store';
import { ModalService } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { InviterColleguesFacade } from './inviter-collegues.facade';
import { InviterColleguesModalComponent } from './ui/inviter-collegues-modal/inviter-collegues-modal.component';

describe('InviterColleguesFacade', () => {
  let facade: InviterColleguesFacade;
  let modal: ModalService;
  let inviteColleagues: Mock;
  let notificationMock: { success: Mock; error: Mock };

  function outcome(
    status: InviteColleaguesStatus,
    sentCount: number,
    ...failedEmails: string[]
  ): InviteColleaguesOutcome {
    return { status, sentCount, failedEmails };
  }

  beforeEach(() => {
    inviteColleagues = vi.fn().mockName('InviteColleaguesUseCase.execute');
    notificationMock = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        InviterColleguesFacade,
        {
          provide: OpStore,
          useValue: { selectedOpData: signal({ nom: 'Saumur Agglomération' }) },
        },
        {
          provide: AuthenticationStore,
          useValue: { sendInvitationsIsPending: signal(false) },
        },
        { provide: InviteColleaguesUseCase, useValue: { execute: inviteColleagues } },
        { provide: NotificationService, useValue: notificationMock },
      ],
    });
    facade = TestBed.inject(InviterColleguesFacade);
    modal = TestBed.inject(ModalService);
    vi.spyOn(modal, 'open');
    vi.spyOn(modal, 'close');
  });

  it('should open the invitation modal for the selected organisme', () => {
    void facade.open();

    expect(modal.open).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'open',
        component: InviterColleguesModalComponent,
        hideCloseButton: true,
        size: 'small',
      }),
    );
    expect(facade.organisme()).toBe('Saumur Agglomération');
    expect(facade.emails()).toEqual([]);
    expect(facade.submitError()).toBeNull();
  });

  it('should close the modal without sending anything on cancel', async () => {
    const opened = facade.open();

    facade.cancel();
    await opened;

    expect(inviteColleagues).not.toHaveBeenCalled();
  });

  it('should close the modal and confirm when every invitation is sent', async () => {
    inviteColleagues.mockResolvedValue(outcome(InviteColleaguesStatus.SENT, 3));
    void facade.open();

    await facade.submit(['a@b.fr', 'c@d.fr', 'e@f.fr']);

    expect(inviteColleagues).toHaveBeenCalledWith(['a@b.fr', 'c@d.fr', 'e@f.fr']);
    expect(modal.close).toHaveBeenCalledOnce();
    expect(notificationMock.success).toHaveBeenCalledWith({
      description: 'Les 3 invitations ont été envoyées.',
    });
    expect(facade.submitError()).toBeNull();
  });

  it('should confirm the sent ones and keep only the refused addresses', async () => {
    inviteColleagues.mockResolvedValue(
      outcome(InviteColleaguesStatus.PARTIALLY_FAILED, 1, 'c@d.fr'),
    );
    void facade.open();

    await facade.submit(['a@b.fr', 'c@d.fr']);

    expect(notificationMock.success).toHaveBeenCalledWith({
      description: 'L’invitation a été envoyée.',
    });
    expect(facade.emails()).toEqual(['c@d.fr']);
    expect(facade.submitError()).toBe(
      'L’invitation n’a pas pu être envoyée à c@d.fr. Merci de réessayer.',
    );
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('should show the error in the modal when nothing was sent', async () => {
    inviteColleagues.mockResolvedValue(
      outcome(InviteColleaguesStatus.UNAVAILABLE, 0, 'a@b.fr'),
    );
    void facade.open();

    await facade.submit(['a@b.fr']);

    expect(notificationMock.success).not.toHaveBeenCalled();
    expect(facade.submitError()).toBe(
      'Le service d’envoi des invitations est momentanément indisponible. Merci de réessayer dans quelques minutes.',
    );
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('should stay silent when the send is aborted', async () => {
    inviteColleagues.mockResolvedValue(
      outcome(InviteColleaguesStatus.ABORTED, 0, 'a@b.fr'),
    );
    void facade.open();

    await facade.submit(['a@b.fr']);

    expect(notificationMock.success).not.toHaveBeenCalled();
    expect(facade.submitError()).toBeNull();
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('should reset the previous state when the modal is opened again', async () => {
    inviteColleagues.mockResolvedValue(
      outcome(InviteColleaguesStatus.PARTIALLY_FAILED, 0, 'a@b.fr'),
    );
    void facade.open();
    await facade.submit(['a@b.fr']);
    facade.cancel();

    void facade.open();

    expect(facade.emails()).toEqual([]);
    expect(facade.submitError()).toBeNull();
  });
});
