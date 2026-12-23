import type { Mock } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { ModalComponent } from '@shared/components/modal/modal.component';
import { NotificationService } from '@shared/components/notification/notification.service';
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { InviterColleguesFacade } from '../../inviter-collegues.facade';

@Component({
  selector: 'ipper-page-stub',
  template: '',
  providers: [InviterColleguesFacade],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class PageStubComponent {
  readonly facade = inject(InviterColleguesFacade);
}

@Component({
  imports: [PageStubComponent, ModalComponent],
  template: '<ipper-page-stub /><ipper-modal />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {}

function pendingMutationStore(name: string, request: Mock): Record<string, unknown> {
  const isPending = signal(false);
  return {
    [`${name}IsPending`]: isPending,
    [name]: async (payload: unknown) => {
      isPending.set(true);
      try {
        return await request(payload);
      } finally {
        isPending.set(false);
      }
    },
  };
}

describe('InviterColleguesModalComponent', () => {
  let user: UserEvent;
  let whenStable: () => Promise<void>;
  let sendInvitations: Mock;
  let success: Mock;

  const dialog = (): HTMLElement => screen.getByRole('dialog');
  const queryDialog = (): HTMLElement | null => screen.queryByRole('dialog');
  const emailInput = (): HTMLElement =>
    within(dialog()).getByRole('textbox', { name: 'Saisissez une adresse e-mail...' });
  const submitButton = (): HTMLElement =>
    within(dialog()).getByRole('button', { name: /^Envoyer/ });

  async function addEmails(...emails: string[]): Promise<void> {
    for (const email of emails) {
      await user.type(emailInput(), `${email}{Enter}`);
    }
    await whenStable();
  }

  beforeEach(async () => {
    user = userEvent.setup();
    sendInvitations = vi.fn().mockName('AuthenticationStore.sendInvitations');
    success = vi.fn();
    const { fixture } = await render(HostComponent, {
      providers: [
        provideZonelessChangeDetection(),
        provideNoopAnimations(),
        {
          provide: OpStore,
          useValue: { selectedOpData: signal({ nom: 'Saumur Agglomération' }) },
        },
        {
          provide: AuthenticationStore,
          useValue: pendingMutationStore('sendInvitations', sendInvitations),
        },
        { provide: NotificationService, useValue: { success, error: vi.fn() } },
      ],
    });
    whenStable = () => fixture.whenStable();

    const page = fixture.debugElement.query(By.directive(PageStubComponent));
    void (page.componentInstance as PageStubComponent).facade.open();
    await whenStable();
  });

  it('should introduce the invitation for the organisme', () => {
    expect(
      within(dialog()).getByRole('heading', { level: 2, name: 'Inviter des collègues' }),
    ).toBeInTheDocument();
    expect(dialog()).toHaveTextContent(
      'Invitez les personnes de Saumur Agglomération qui travaillent sur le patrimoine.',
    );
    expect(dialog()).toHaveTextContent('Séparez les adresses par une virgule.');
  });

  it('should disable the submit button without any address', () => {
    expect(submitButton()).toHaveTextContent('Envoyer l’invitation');
    expect(submitButton()).toBeDisabled();
  });

  it('should show each address as a chip and count them on the button', async () => {
    await addEmails('m.delouhans@saumur.fr', 'a.ribes@saumur.fr', 'c.white@saumur.fr');

    expect(within(dialog()).getByText('a.ribes@saumur.fr')).toBeInTheDocument();
    expect(submitButton()).toHaveTextContent('Envoyer les 3 invitations');
    expect(submitButton()).toBeEnabled();
  });

  it('should split addresses separated by a comma', async () => {
    await user.type(emailInput(), 'a.ribes@saumur.fr,c.white@saumur.fr,');
    await whenStable();

    expect(submitButton()).toHaveTextContent('Envoyer les 2 invitations');
  });

  it('should reject an invalid address with a message under the field', async () => {
    await user.type(emailInput(), 'pas-une-adresse{Enter}');
    await whenStable();

    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'Veuillez saisir une adresse e-mail valide.',
    );
    expect(submitButton()).toBeDisabled();
  });

  it('should send the invitations, close the modal and confirm', async () => {
    sendInvitations.mockResolvedValue({
      status: 'success',
      value: { total: 2, queued: 2, failedEmails: [] },
    });
    await addEmails('a.ribes@saumur.fr', 'c.white@saumur.fr');

    await user.click(submitButton());
    await whenStable();

    expect(sendInvitations).toHaveBeenCalledWith([
      'a.ribes@saumur.fr',
      'c.white@saumur.fr',
    ]);
    await waitFor(() => expect(queryDialog()).toBeNull());
    expect(success).toHaveBeenCalledWith({
      description: 'Les 2 invitations ont été envoyées.',
    });
  });

  it('should keep the refused addresses in the modal', async () => {
    sendInvitations.mockResolvedValue({
      status: 'success',
      value: { total: 2, queued: 1, failedEmails: ['c.white@saumur.fr'] },
    });
    await addEmails('a.ribes@saumur.fr', 'c.white@saumur.fr');

    await user.click(submitButton());
    await whenStable();

    expect(success).toHaveBeenCalledWith({ description: 'L’invitation a été envoyée.' });
    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'L’invitation n’a pas pu être envoyée à c.white@saumur.fr. Merci de réessayer.',
    );
    expect(within(dialog()).queryByText('a.ribes@saumur.fr')).not.toBeInTheDocument();
    expect(within(dialog()).getByText('c.white@saumur.fr')).toBeInTheDocument();
  });

  it('should explain when the sending service is unavailable', async () => {
    sendInvitations.mockResolvedValue({
      status: 'error',
      error: new HttpErrorResponse({ status: 503 }),
    });
    await addEmails('a.ribes@saumur.fr');

    await user.click(submitButton());
    await whenStable();

    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'Le service d’envoi des invitations est momentanément indisponible.',
    );
    expect(success).not.toHaveBeenCalled();
  });

  it('should close without sending on cancel', async () => {
    await addEmails('a.ribes@saumur.fr');

    await user.click(within(dialog()).getByRole('button', { name: 'Annuler' }));

    await waitFor(() => expect(queryDialog()).toBeNull());
    expect(sendInvitations).not.toHaveBeenCalled();
  });
});
