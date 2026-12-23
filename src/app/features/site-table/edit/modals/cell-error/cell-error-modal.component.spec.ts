import {
  ChangeDetectionStrategy,
  Component,
  provideZonelessChangeDetection,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { render, screen, within } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { ModalComponent } from '@shared/components/modal/modal.component';
import { ModalService } from '@shared/components/modal/modal.service';
import {
  CellErrorModalComponent,
  CellErrorModalData,
} from './cell-error-modal.component';

@Component({
  imports: [ModalComponent],
  template: '<ipper-modal />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {}

describe('CellErrorModalComponent', () => {
  let user: UserEvent;
  let whenStable: () => Promise<void>;
  let closed: Promise<void | undefined>;

  const dialog = (): HTMLElement =>
    screen.getByRole('dialog', { name: 'Erreur de saisie' });
  const acknowledgeButton = (): HTMLElement =>
    within(dialog()).getByRole('button', { name: "J'ai compris" });

  beforeEach(async () => {
    user = userEvent.setup();
    const { fixture } = await render(HostComponent, {
      // TODO : supprimer provideNoopAnimations() une fois les animations @angular/animations
      // retirées des composants (ModalComponent : triggers @toggleCurtain et @toggleModal)
      providers: [provideZonelessChangeDetection(), provideNoopAnimations()],
    });
    whenStable = () => fixture.whenStable();

    closed = TestBed.inject(ModalService).open<void, CellErrorModalData>({
      type: 'open',
      component: CellErrorModalComponent,
      title: 'Erreur de saisie',
      hideCloseButton: true,
      data: { fieldLabel: 'Nom' },
    });
    await whenStable();
  });

  it('should open a modal dialog focused on its title', () => {
    expect(dialog(), 'the dialog should be modal').toHaveAttribute('aria-modal', 'true');
    expect(
      within(dialog()).getByRole('heading', { level: 2, name: 'Erreur de saisie' }),
      'the focus should land on the title',
    ).toHaveFocus();
  });

  it('should name the field in error', () => {
    expect(dialog()).toHaveTextContent(
      'Le champ Nom contient une erreur. Corrigez-la avant de poursuivre.',
    );
    expect(
      within(dialog()).getByText('Nom').tagName,
      'the field name is emphasized',
    ).toBe('STRONG');
  });

  it('should offer the acknowledgement as the only action', () => {
    const actions = within(dialog()).getByRole('group', {
      name: 'Actions de confirmation',
    });

    expect(within(actions).getAllByRole('button')).toEqual([acknowledgeButton()]);
    expect(within(dialog()).getAllByRole('button'), 'no close button').toHaveLength(1);
  });

  it('should close the dialog on acknowledgement', async () => {
    await user.click(acknowledgeButton());
    await whenStable();

    await expect(closed, 'the caller is released without value').resolves.toBeUndefined();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
