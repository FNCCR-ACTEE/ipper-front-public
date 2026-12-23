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
  ConfirmDeleteSitesComponent,
  ConfirmDeleteSitesData,
} from './confirm-delete-sites.component';

@Component({
  imports: [ModalComponent],
  template: '<ipper-modal />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {}

describe('ConfirmDeleteSitesComponent', () => {
  let user: UserEvent;
  let whenStable: () => Promise<void>;
  let closed: Promise<boolean | undefined>;

  const dialog = (): HTMLElement => screen.getByRole('dialog');
  const actions = (): HTMLElement =>
    within(dialog()).getByRole('group', { name: 'Actions de confirmation' });

  const open = async (data: ConfirmDeleteSitesData): Promise<void> => {
    user = userEvent.setup();
    const { fixture } = await render(HostComponent, {
      // TODO : supprimer provideNoopAnimations() une fois les animations @angular/animations
      // retirées des composants (ModalComponent : triggers @toggleCurtain et @toggleModal)
      providers: [provideZonelessChangeDetection(), provideNoopAnimations()],
    });
    whenStable = () => fixture.whenStable();

    closed = TestBed.inject(ModalService).open<boolean, ConfirmDeleteSitesData>({
      type: 'open',
      component: ConfirmDeleteSitesComponent,
      title: 'Suppression de sites',
      data,
    });
    await whenStable();
  };

  it('should warn that the deletion of the sites is final', async () => {
    await open({ count: 12, hasPdl: false });

    expect(dialog()).toHaveTextContent(
      'Vous êtes sur le point de supprimer 12 sites de votre inventaire. Cette suppression est définitive et irréversible.',
    );
    expect(within(dialog()).getByRole('strong')).toHaveTextContent(
      'Cette suppression est définitive et irréversible.',
    );
    expect(within(dialog()).queryByText('Points de livraisons dissociés')).toBeNull();
  });

  it('should use the singular for a single site', async () => {
    await open({ count: 1, hasPdl: false });

    expect(dialog()).toHaveTextContent(
      'Vous êtes sur le point de supprimer 1 site de votre inventaire.',
    );
    expect(
      within(actions()).getByRole('button', { name: 'Supprimer 1 site' }),
    ).toBeInTheDocument();
  });

  it('should explain that the attached PDL will be dissociated', async () => {
    await open({ count: 3, hasPdl: true });

    expect(
      within(dialog()).getByText('Points de livraisons dissociés'),
    ).toBeInTheDocument();
    expect(dialog()).toHaveTextContent(
      'Les PDL rattachés à ces sites seront automatiquement dissociés.',
    );
  });

  it('should resolve true when the deletion is confirmed', async () => {
    await open({ count: 12, hasPdl: false });

    await user.click(
      within(actions()).getByRole('button', { name: 'Supprimer 12 sites' }),
    );
    await whenStable();

    await expect(closed).resolves.toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should resolve false when the deletion is cancelled', async () => {
    await open({ count: 12, hasPdl: false });

    await user.click(within(actions()).getByRole('button', { name: 'Annuler' }));
    await whenStable();

    await expect(closed).resolves.toBe(false);
  });
});
