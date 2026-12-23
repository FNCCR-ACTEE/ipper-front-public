import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { DemandesHistoriqueComponent } from './demandes-historique.component';

@Component({
  imports: [DemandesHistoriqueComponent],
  template: `
    <ipper-demandes-historique label="demandes acceptées" [count]="count()">
      <p>Entrée de l’historique</p>
    </ipper-demandes-historique>
  `,
})
class HostComponent {
  readonly count = signal(3);
}

describe('DemandesHistoriqueComponent', () => {
  const toggle = (): HTMLElement =>
    screen.getByRole('button', { name: /l’historique des demandes acceptées/ });

  beforeEach(async () => {
    const { fixture } = await render(HostComponent, {
      providers: [provideZonelessChangeDetection()],
    });
    await fixture.whenStable();
  });

  it('should be collapsed by default', () => {
    expect(toggle(), 'the toggle should invite to show the history').toHaveAccessibleName(
      'Afficher l’historique des demandes acceptées (3)',
    );
    expect(toggle(), 'the toggle should be collapsed').toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(
      screen.queryByText('Entrée de l’historique'),
      'the entries should be hidden',
    ).toBeNull();
  });

  it('should expand and collapse the history', async () => {
    const user = userEvent.setup();

    await user.click(toggle());

    expect(toggle(), 'the toggle should invite to hide the history').toHaveAccessibleName(
      'Cacher l’historique des demandes acceptées (3)',
    );
    expect(toggle(), 'the toggle should be expanded').toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(
      screen.getByText('Entrée de l’historique'),
      'the entries should be displayed',
    ).toBeInTheDocument();

    await user.click(toggle());

    expect(
      screen.queryByText('Entrée de l’historique'),
      'the entries should be hidden again',
    ).toBeNull();
  });

  it('should be reachable as a heading', () => {
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Afficher l’historique des demandes acceptées (3)',
      }),
    ).toBeInTheDocument();
  });
});
