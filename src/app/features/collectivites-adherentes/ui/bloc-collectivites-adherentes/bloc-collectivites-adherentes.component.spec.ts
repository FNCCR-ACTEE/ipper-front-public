import { provideZonelessChangeDetection, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CollectivitesAdherentesFacade } from '../../collectivites-adherentes.facade';
import {
  isDeclaredScenario,
  isUndeclaredScenario,
  ScenarioCollectivitesAdherentes,
} from '../../collectivites-adherentes.scenario';
import { BlocCollectivitesAdherentesComponent } from './bloc-collectivites-adherentes.component';

const ORGA = 'Saumur Agglomération';

describe('BlocCollectivitesAdherentesComponent', () => {
  let facade: Record<string, unknown> & {
    openDeclaration: ReturnType<typeof vi.fn>;
    contactSupport: ReturnType<typeof vi.fn>;
  };

  async function setup(
    scenario: ScenarioCollectivitesAdherentes | null,
    adminCount = 1,
  ): Promise<HTMLElement> {
    facade = {
      scenario: signal(scenario),
      isUndeclared: signal(isUndeclaredScenario(scenario)),
      isDeclared: signal(isDeclaredScenario(scenario)),
      canEditList: signal(scenario === ScenarioCollectivitesAdherentes.DECLARED_ADMIN),
      collectivitesCount: signal(34),
      collectivites: signal([]),
      lastUpdateDate: signal('13/10/2026'),
      lastUpdateAuthor: signal('Alexandra Kostanov'),
      organisme: signal(ORGA),
      adminCount: signal(adminCount),
      otherUsersCount: signal(5),
      invitations: signal([]),
      isNotifying: signal(false),
      openDeclaration: vi.fn(),
      notifyAdmins: vi.fn().mockResolvedValue(undefined),
      proposeAdmin: vi.fn(),
      contactSupport: vi.fn(),
      trackInvitations: vi.fn(),
      refresh: vi.fn(),
    };
    const { fixture } = await render(BlocCollectivitesAdherentesComponent, {
      providers: [
        provideZonelessChangeDetection(),
        { provide: CollectivitesAdherentesFacade, useValue: facade },
      ],
    });
    return fixture.nativeElement;
  }

  it('shows the block titled without a count with the declaration prompt for an admin', async () => {
    const host = await setup(ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN);

    expect(host.hidden).toBe(false);
    expect(
      screen.getByRole('heading', { level: 4, name: 'Collectivités adhérentes' }),
    ).toBeTruthy();
    expect(
      screen.getByText(`Aucune collectivité adhérente déclarée pour ${ORGA}`),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Déclarer les collectivités' }),
    ).toBeTruthy();
  });

  it('uses the plural wording for a member with several administrators', async () => {
    await setup(ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN, 2);

    expect(
      screen.getByText(
        `Les administrateurs de ${ORGA} n’ont pas encore déclaré les collectivités adhérentes`,
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Notifier vos administrateurs/ }),
    ).toBeTruthy();
  });

  it('offers to propose an administrator when the OP has none', async () => {
    await setup(ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN);

    expect(
      screen.getByRole('button', { name: /Proposer un administrateur/ }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /Contacter le support/ })).toBeTruthy();
  });

  it('is hidden for an OP without member collectivités', async () => {
    const host = await setup(null);

    expect(host.hidden).toBe(true);
  });

  it('shows the count, the support and edit actions for an admin once declared', async () => {
    const host = await setup(ScenarioCollectivitesAdherentes.DECLARED_ADMIN);

    expect(host.hidden).toBe(false);
    expect(
      screen.getByRole('heading', { level: 4, name: 'Collectivités adhérentes (34)' }),
    ).toBeTruthy();
    expect(
      screen.queryByText(`Aucune collectivité adhérente déclarée pour ${ORGA}`),
    ).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Modifier la liste' }));
    expect(facade.openDeclaration).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Contacter le support' }));
    expect(facade.contactSupport).toHaveBeenCalled();
  });

  it('hides the edit action from a member once declared', async () => {
    await setup(ScenarioCollectivitesAdherentes.DECLARED_USER);

    expect(screen.getByRole('button', { name: 'Contacter le support' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Modifier la liste' })).toBeNull();
  });
});
