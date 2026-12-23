import { provideZonelessChangeDetection, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { AdminProposition } from '@domains/admin-propositions/admin-propositions.models';
import { CollectivitesAdherentesFacade } from '../../collectivites-adherentes.facade';
import { ScenarioCollectivitesAdherentes } from '../../collectivites-adherentes.scenario';
import { EncartCollectivitesAdherentesComponent } from './encart-collectivites-adherentes.component';

const ORGA = 'Saumur Agglomération';

function invitation(i: number): AdminProposition {
  return {
    email: `invite${i}@saumur.fr`,
    createdAt: `2026-11-0${i}T10:00:00Z`,
    proposedBy: { prenom: 'Kristof', nom: 'Sona' },
  };
}

describe('EncartCollectivitesAdherentesComponent', () => {
  async function setup(
    scenario: ScenarioCollectivitesAdherentes | null,
    options: {
      adminCount?: number;
      invitations?: AdminProposition[];
      format?: 'page' | 'drawer';
    } = {},
  ) {
    const facade = {
      scenario: signal(scenario),
      organisme: signal(ORGA),
      adminCount: signal(options.adminCount ?? 1),
      otherUsersCount: signal(5),
      invitations: signal(options.invitations ?? []),
      isNotifying: signal(false),
      openDeclaration: vi.fn(),
      notifyAdmins: vi.fn().mockResolvedValue(undefined),
      proposeAdmin: vi.fn(),
      contactSupport: vi.fn(),
      trackInvitations: vi.fn(),
      refresh: vi.fn(),
    };
    const { fixture } = await render(EncartCollectivitesAdherentesComponent, {
      inputs: { format: options.format ?? 'page' },
      providers: [
        provideZonelessChangeDetection(),
        { provide: CollectivitesAdherentesFacade, useValue: facade },
      ],
    });
    return { facade, host: fixture.nativeElement, user: userEvent.setup() };
  }

  it('reloads the status when displayed', async () => {
    const { facade } = await setup(null);

    expect(facade.refresh).toHaveBeenCalledTimes(1);
  });

  it.each([
    ScenarioCollectivitesAdherentes.DECLARED_ADMIN,
    ScenarioCollectivitesAdherentes.DECLARED_USER,
    null,
  ])('renders nothing and takes no space in scenario %s', async (scenario) => {
    const { host } = await setup(scenario);

    expect(screen.queryByRole('region', { name: 'Collectivités adhérentes' })).toBeNull();
    expect(host).toHaveAttribute('hidden');
  });

  it('undeclaredAdmin · shows the violet banner and opens the declaration flow', async () => {
    const { facade, host, user } = await setup(
      ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN,
    );

    expect(host).not.toHaveAttribute('hidden');

    expect(
      screen.getByRole('heading', {
        name: `Aucune collectivité adhérente déclarée pour ${ORGA}`,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/vous et les 5 autres utilisateurs/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Déclarer les collectivités' }));
    expect(facade.openDeclaration).toHaveBeenCalled();
  });

  it('undeclaredAdmin · drawer format uses the longer button label', async () => {
    await setup(ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN, { format: 'drawer' });

    expect(
      screen.getByRole('button', { name: 'Déclarer les collectivités adhérentes' }),
    ).toBeInTheDocument();
  });

  it('undeclaredUserWithAdmin · singular with one administrator', async () => {
    const { facade, user } = await setup(
      ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN,
      { adminCount: 1 },
    );

    expect(
      screen.getByRole('heading', { name: /^L’administrateur de Saumur Agglomération/ }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Notifier votre administrateur' }),
    );
    expect(facade.notifyAdmins).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Contacter le support' }));
    expect(facade.contactSupport).toHaveBeenCalled();
  });

  it('undeclaredUserWithAdmin · plural with several administrators', async () => {
    await setup(ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN, {
      adminCount: 2,
    });

    expect(
      screen.getByRole('heading', {
        name: /^Les administrateurs de Saumur Agglomération/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Notifier vos administrateurs' }),
    ).toBeInTheDocument();
  });

  it('undeclaredUserWithoutAdmin · proposes an administrator', async () => {
    const { facade, user } = await setup(
      ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN,
    );

    expect(
      screen.getByRole('heading', { name: 'Aucune collectivité adhérente déclarée' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Proposer un administrateur' }));
    expect(facade.proposeAdmin).toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'Contacter le support' }),
    ).toBeInTheDocument();
  });

  it('undeclaredUserWithoutAdmin · lists the 3 latest invitations, "Voir plus" shows the rest and "Voir moins" hides it again', async () => {
    const { user } = await setup(
      ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN,
      {
        invitations: [1, 2, 3, 4].map(invitation),
      },
    );

    expect(screen.getAllByText(/^Invitation envoyée par Kristof Sona/)).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: 'Voir plus' }));

    expect(screen.getAllByText(/^Invitation envoyée par Kristof Sona/)).toHaveLength(4);
    expect(screen.queryByRole('button', { name: 'Voir plus' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Voir moins' }));

    expect(screen.getAllByText(/^Invitation envoyée par Kristof Sona/)).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Voir plus' })).toBeInTheDocument();
  });

  it('undeclaredUserWithoutAdmin · no "Voir plus" with 3 invitations or fewer', async () => {
    await setup(ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN, {
      invitations: [1, 2, 3].map(invitation),
    });

    expect(screen.getAllByText(/^Invitation envoyée/)).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Voir plus' })).toBeNull();
  });

  it('undeclaredUserWithoutAdmin · drawer format hides the sent invitations', async () => {
    const { facade } = await setup(
      ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN,
      { format: 'drawer', invitations: [1, 2, 3, 4].map(invitation) },
    );

    expect(
      screen.getByRole('button', { name: 'Proposer un administrateur' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Invitation envoyée/)).toBeNull();
    expect(facade.trackInvitations).not.toHaveBeenCalled();
  });

  it.each([
    [ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN, false],
    [ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN, false],
    [ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN, true],
  ] as const)('%s · tracks the sent invitations: %s', async (scenario, tracked) => {
    const { facade } = await setup(scenario);

    expect(facade.trackInvitations).toHaveBeenCalledTimes(tracked ? 1 : 0);
  });
});
