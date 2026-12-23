import { provideZonelessChangeDetection, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { ModalService } from '@shared/components/modal/modal.service';
import {
  RefusDemandeModalComponent,
  RefusDemandeModalData,
} from './refus-demande-modal.component';

const data: RefusDemandeModalData = {
  collectivite: 'Toulouse Métropole',
  siren: '243100633',
  email: 'j.dupont@energy.com',
};

describe('RefusDemandeModalComponent', () => {
  let user: UserEvent;
  const close = vi.fn().mockName('ModalService.close');

  const motifField = (): HTMLElement =>
    screen.getByRole('textbox', { name: 'Motif du refus' });
  const confirmButton = (): HTMLElement =>
    screen.getByRole('button', { name: 'Confirmer le refus' });
  const cancelButton = (): HTMLElement => screen.getByRole('button', { name: 'Annuler' });

  beforeEach(async () => {
    close.mockReset();
    user = userEvent.setup();

    const { fixture } = await render(RefusDemandeModalComponent, {
      providers: [
        provideZonelessChangeDetection(),
        { provide: ModalService, useValue: { close, data: signal(data) } },
      ],
    });
    await fixture.whenStable();
  });

  describe('summary', () => {
    it('should remind the collectivite and its SIREN', () => {
      expect(
        screen.getByText('Toulouse Métropole'),
        'the collectivite should be reminded',
      ).toBeInTheDocument();
      expect(
        screen.getByText('SIREN 243 100 633'),
        'the formatted SIREN should be reminded',
      ).toBeInTheDocument();
    });

    it('should warn that an email will be sent to the user', () => {
      expect(
        screen.getByText(
          "Un email sera envoyé à j.dupont@energy.com pour l'informer du refus.",
        ),
        'the email of the user should be mentioned',
      ).toBeInTheDocument();
    });
  });

  describe('motif', () => {
    it('should offer a required motif field', () => {
      expect(motifField(), 'the motif should be empty at first').toHaveValue('');
      expect(
        screen.getByText('Champs requis'),
        'the required fields legend should be displayed',
      ).toBeInTheDocument();
    });

    it('should disable the confirmation while the motif is empty', () => {
      expect(confirmButton(), 'confirmation needs a motif').toBeDisabled();
    });

    it('should keep the confirmation disabled for a blank motif', async () => {
      await user.type(motifField(), '   ');

      expect(confirmButton(), 'a blank motif is not a motif').toBeDisabled();
    });

    it('should enable the confirmation as soon as a motif is typed', async () => {
      await user.type(motifField(), 'Hors périmètre');

      expect(confirmButton(), 'a typed motif allows confirmation').toBeEnabled();
    });
  });

  describe('actions', () => {
    it('should close the modal with the trimmed motif on confirmation', async () => {
      await user.type(motifField(), '  Hors périmètre  ');

      await user.click(confirmButton());

      expect(close, 'the motif should be returned to the caller').toHaveBeenCalledWith({
        type: 'close',
        value: 'Hors périmètre',
      });
    });

    it('should close the modal without motif on cancellation', async () => {
      await user.type(motifField(), 'Hors périmètre');

      await user.click(cancelButton());

      expect(close, 'no motif should be returned').toHaveBeenCalledWith();
    });
  });
});
