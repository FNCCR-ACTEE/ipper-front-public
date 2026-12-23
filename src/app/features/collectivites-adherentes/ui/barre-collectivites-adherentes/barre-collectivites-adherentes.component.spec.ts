import { provideZonelessChangeDetection, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CollectivitesAdherentesFacade } from '../../collectivites-adherentes.facade';
import { ScenarioCollectivitesAdherentes } from '../../collectivites-adherentes.scenario';
import { BarreCollectivitesAdherentesComponent } from './barre-collectivites-adherentes.component';

describe('BarreCollectivitesAdherentesComponent', () => {
  async function setup(
    scenario: ScenarioCollectivitesAdherentes | null,
    options: { collectivitesCount?: number; adminCount?: number } = {},
  ) {
    const facade = {
      scenario: signal(scenario),
      collectivitesCount: signal(options.collectivitesCount ?? 34),
      adminCount: signal(options.adminCount ?? 1),
      openDeclaration: vi.fn(),
      refresh: vi.fn(),
    };
    await render(BarreCollectivitesAdherentesComponent, {
      providers: [
        provideZonelessChangeDetection(),
        { provide: CollectivitesAdherentesFacade, useValue: facade },
      ],
    });
    return { facade, user: userEvent.setup() };
  }

  it('reloads the status when displayed', async () => {
    const { facade } = await setup(null);

    expect(facade.refresh).toHaveBeenCalledTimes(1);
  });

  it('declaredAdmin · shows the count and opens the declaration flow in edit mode', async () => {
    const { facade, user } = await setup(ScenarioCollectivitesAdherentes.DECLARED_ADMIN);

    expect(screen.getByText('34 collectivités adhérentes')).toBeInTheDocument();
    expect(screen.getByText('Une collectivité manque ?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Modifier la liste' }));
    expect(facade.openDeclaration).toHaveBeenCalled();
  });

  it('declaredAdmin · singular with one collectivité', async () => {
    await setup(ScenarioCollectivitesAdherentes.DECLARED_ADMIN, {
      collectivitesCount: 1,
    });

    expect(screen.getByText('1 collectivité adhérente')).toBeInTheDocument();
  });

  it('declaredUser · singular administrator, without button', async () => {
    await setup(ScenarioCollectivitesAdherentes.DECLARED_USER, { adminCount: 1 });

    expect(screen.getByText('34 collectivités adhérentes')).toBeInTheDocument();
    expect(screen.getByText('Liste gérée par votre administrateur')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('declaredUser · plural administrators', async () => {
    await setup(ScenarioCollectivitesAdherentes.DECLARED_USER, { adminCount: 3 });

    expect(screen.getByText('Liste gérée par vos administrateurs')).toBeInTheDocument();
  });

  it('declaredUser · no administrator falls back to the organisation', async () => {
    await setup(ScenarioCollectivitesAdherentes.DECLARED_USER, { adminCount: 0 });

    expect(screen.getByText('Liste gérée par votre organisme')).toBeInTheDocument();
  });

  it.each([
    ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN,
    ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN,
    ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN,
    null,
  ])('renders nothing in scenario %s', async (scenario) => {
    await setup(scenario);

    expect(screen.queryByRole('region', { name: 'Collectivités adhérentes' })).toBeNull();
  });
});
