import { provideZonelessChangeDetection, signal } from '@angular/core';
import { CollectiviteAdherente } from '@domains/declarations-perimetre/declarations-perimetre.models';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CollectivitesAdherentesFacade } from '../../collectivites-adherentes.facade';
import { CollectivitesDeclareesComponent } from './collectivites-declarees.component';

const collectivite = (nom: string, siren: string | null): CollectiviteAdherente => ({
  id: siren ?? nom,
  nom,
  typeOp: 'COMMUNE',
  siren,
});

const COLLECTIVITES = [
  collectivite('Allonnes', '214900016'),
  collectivite('Doué-en-Anjou', '200060549'),
  collectivite('Gennes-Val-de-Loire', '200060879'),
  collectivite('Vivy', null),
];

describe('CollectivitesDeclareesComponent', () => {
  async function setup(canEditList = true): Promise<void> {
    await render(CollectivitesDeclareesComponent, {
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: CollectivitesAdherentesFacade,
          useValue: {
            collectivites: signal(COLLECTIVITES),
            canEditList: signal(canEditList),
            lastUpdateDate: signal('13/10/2026'),
            lastUpdateAuthor: signal('Alexandra Kostanov'),
          },
        },
      ],
    });
  }

  const names = (): string[] =>
    screen
      .queryAllByRole('listitem')
      .map((item) => item.firstElementChild?.textContent ?? '');

  it('shows the last update and every collectivité with its SIREN', async () => {
    await setup();

    expect(screen.getByText('13/10/2026')).toBeTruthy();
    expect(screen.getByText('Alexandra Kostanov')).toBeTruthy();
    expect(names()).toEqual(['Allonnes', 'Doué-en-Anjou', 'Gennes-Val-de-Loire', 'Vivy']);
    expect(screen.getByText('SIREN 200 060 549')).toBeTruthy();
    expect(screen.getAllByText(/^SIREN /)).toHaveLength(3);
  });

  it('filters by name or SIREN from 2 characters', async () => {
    await setup();
    const search = screen.getByRole('searchbox', {
      name: 'Rechercher une collectivité par nom ou SIREN',
    });

    await userEvent.type(search, 'd');
    expect(names()).toHaveLength(4);

    await userEvent.type(search, 'oue');
    await waitFor(() => expect(names()).toEqual(['Doué-en-Anjou']));

    await userEvent.clear(search);
    await userEvent.type(search, '200 060');
    await waitFor(() =>
      expect(names()).toEqual(['Doué-en-Anjou', 'Gennes-Val-de-Loire']),
    );
  });

  it('shows a message when no collectivité matches', async () => {
    await setup();

    await userEvent.type(screen.getByRole('searchbox'), 'Paris');

    expect(
      await screen.findByText('Aucune collectivité ne correspond à votre recherche'),
    ).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('clears the search', async () => {
    await setup();
    await userEvent.type(screen.getByRole('searchbox'), 'Paris');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Effacer la recherche' }),
    );

    await waitFor(() => expect(names()).toHaveLength(4));
  });

  it('tells an administrator that the edit replaces the whole list', async () => {
    await setup(true);

    expect(
      screen.getByText(
        '« Modifier la liste » remplace la liste complète par un nouvel import.',
      ),
    ).toBeTruthy();
  });

  it('points a member to an administrator', async () => {
    await setup(false);

    expect(
      screen.getByText(
        'Une collectivité manque ou n’adhère plus ? Contactez votre administrateur.',
      ),
    ).toBeTruthy();
  });
});
