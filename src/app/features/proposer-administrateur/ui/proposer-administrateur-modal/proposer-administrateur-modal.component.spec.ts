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
import { AdminPropositionsStore } from '@domains/admin-propositions/admin-propositions.store';
import { OpStore } from '@domains/op/op.store';
import { ModalComponent } from '@shared/components/modal/modal.component';
import { NotificationService } from '@shared/components/notification/notification.service';
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { ProposerAdministrateurFacade } from '../../proposer-administrateur.facade';

@Component({
  selector: 'ipper-page-stub',
  template: '',
  providers: [ProposerAdministrateurFacade],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class PageStubComponent {
  readonly facade = inject(ProposerAdministrateurFacade);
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

describe('ProposerAdministrateurModalComponent', () => {
  let user: UserEvent;
  let whenStable: () => Promise<void>;
  let proposeAdmin: Mock;

  const dialog = (): HTMLElement => screen.getByRole('dialog');
  const emailInput = (): HTMLElement =>
    within(dialog()).getByRole('textbox', {
      name: 'Saisissez une ou plusieurs adresses e-mail',
    });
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
    proposeAdmin = vi.fn().mockName('AdminPropositionsStore.proposeAdmin');
    const { fixture } = await render(HostComponent, {
      providers: [
        provideZonelessChangeDetection(),
        provideNoopAnimations(),
        {
          provide: OpStore,
          useValue: {
            selectedOpId: signal('219400012'),
            selectedOpData: signal({ nom: 'Saumur Agglomération' }),
          },
        },
        {
          provide: AdminPropositionsStore,
          useValue: pendingMutationStore('proposeAdmin', proposeAdmin),
        },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });
    whenStable = () => fixture.whenStable();

    const page = fixture.debugElement.query(By.directive(PageStubComponent));
    void (page.componentInstance as PageStubComponent).facade.open();
    await whenStable();
  });

  it('should name the organisme in the title', () => {
    expect(
      within(dialog()).getByRole('heading', {
        level: 2,
        name: 'Proposer un administrateur pour Saumur Agglomération',
      }),
    ).toBeInTheDocument();
  });

  it('should disable the submit button without any address', () => {
    expect(submitButton()).toHaveTextContent('Envoyer l’invitation');
    expect(submitButton()).toBeDisabled();
  });

  it('should show each address as a chip and count them on the button', async () => {
    await addEmails('maire@commune.fr', 'dgs@commune.fr', 'dst@commune.fr');

    expect(within(dialog()).getByText('maire@commune.fr')).toBeInTheDocument();
    expect(submitButton()).toHaveTextContent('Envoyer les 3 invitations');
    expect(submitButton()).toBeEnabled();
  });

  it('should reject an invalid address with a message under the field', async () => {
    await user.type(emailInput(), 'pas-une-adresse{Enter}');
    await whenStable();

    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'Veuillez saisir une adresse e-mail valide.',
    );
    expect(submitButton()).toBeDisabled();
  });

  it('should block more than 10 addresses', async () => {
    await addEmails(
      ...Array.from({ length: 11 }, (_, index) => `user${index}@commune.fr`),
    );

    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      '10 adresses au maximum.',
    );
    expect(submitButton()).toBeDisabled();
  });

  it('should show the send error in the modal and keep the addresses', async () => {
    proposeAdmin.mockResolvedValue({
      status: 'error',
      error: new HttpErrorResponse({ status: 503 }),
    });
    await addEmails('maire@commune.fr');

    await user.click(submitButton());
    await whenStable();

    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'L’invitation n’a pas pu être envoyée. Merci de réessayer.',
    );
    expect(within(dialog()).getByText('maire@commune.fr')).toBeInTheDocument();
  });

  it('should block the send while an invalid address remains next to a valid one', async () => {
    await addEmails('maire@commune.fr');
    await user.type(emailInput(), 'dgs@{Enter}');
    await whenStable();

    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'Veuillez saisir une adresse e-mail valide.',
    );
    expect(submitButton()).toBeDisabled();

    await user.click(submitButton());
    expect(proposeAdmin).not.toHaveBeenCalled();
  });

  it('should reject an address without a top-level domain', async () => {
    await addEmails('maire@commune');

    expect(within(dialog()).queryByText('maire@commune')).not.toBeInTheDocument();
    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'Veuillez saisir une adresse e-mail valide.',
    );
  });

  it('should count duplicated addresses once', async () => {
    await addEmails('maire@commune.fr', 'Maire@commune.fr');

    expect(submitButton()).toHaveTextContent('Envoyer l’invitation');
    expect(submitButton()).toBeEnabled();
  });

  it('should accept 10 distinct addresses plus a duplicate', async () => {
    await addEmails(
      ...Array.from({ length: 10 }, (_, index) => `user${index}@commune.fr`),
      'user0@commune.fr',
    );

    expect(within(dialog()).queryByRole('alert')).not.toBeInTheDocument();
    expect(submitButton()).toHaveTextContent('Envoyer les 10 invitations');
    expect(submitButton()).toBeEnabled();
  });

  it('should lock the field and the buttons during the send', async () => {
    let respond!: (response: unknown) => void;
    proposeAdmin.mockReturnValue(new Promise((resolve) => (respond = resolve)));
    await addEmails('maire@commune.fr');

    await user.click(submitButton());
    await whenStable();

    expect(emailInput()).toBeDisabled();
    expect(submitButton()).toBeDisabled();
    expect(within(dialog()).getByRole('button', { name: 'Annuler' })).toBeDisabled();

    respond({ status: 'error', error: new HttpErrorResponse({ status: 503 }) });

    await waitFor(() => expect(emailInput()).toBeEnabled());
    expect(submitButton()).toBeEnabled();
    expect(within(dialog()).getByRole('button', { name: 'Annuler' })).toBeEnabled();
  });

  it('should keep a pasted invalid address in the field and block the send', async () => {
    await user.click(emailInput());
    await user.paste('maire@commune.fr; dgs@commune');
    await whenStable();

    expect(within(dialog()).getByText('maire@commune.fr')).toBeInTheDocument();
    expect(emailInput()).toHaveValue('dgs@commune');
    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'Veuillez saisir une adresse e-mail valide.',
    );
    expect(submitButton()).toBeDisabled();

    await user.type(emailInput(), '.fr{Enter}');
    await whenStable();

    expect(within(dialog()).queryByRole('alert')).not.toBeInTheDocument();
    expect(submitButton()).toHaveTextContent('Envoyer les 2 invitations');
    expect(submitButton()).toBeEnabled();
  });

  it('should keep every pasted invalid address', async () => {
    await user.click(emailInput());
    await user.paste('dgs@; maire@commune.fr; dst@commune');
    await whenStable();

    expect(emailInput()).toHaveValue('dgs@, dst@commune');
    expect(submitButton()).toBeDisabled();
  });
});
