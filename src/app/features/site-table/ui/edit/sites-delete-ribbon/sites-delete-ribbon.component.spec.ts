import { signal } from '@angular/core';
import { ComponentFixtureAutoDetect } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import {
  SitesDeleteRibbonComponent,
  TOO_MANY_SITES_TOOLTIP,
} from './sites-delete-ribbon.component';

const RIBBON_NAME = 'Suppression des sites sélectionnés';

describe('SitesDeleteRibbonComponent', () => {
  const setup = async () => {
    const facade = {
      selectedSitesCount: signal(0),
      tooManySelectedSites: signal(false),
      deleteSelectedSites: vi.fn().mockResolvedValue(undefined),
    };
    const { fixture } = await render(SitesDeleteRibbonComponent, {
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: SiteTableEditFacade, useValue: facade },
      ],
    });

    const select = async (count: number): Promise<void> => {
      facade.selectedSitesCount.set(count);
      await fixture.whenStable();
    };

    return { facade, select, user: userEvent.setup() };
  };

  const ribbon = (): HTMLElement => screen.getByRole('region', { name: RIBBON_NAME });
  const confirmButton = (): HTMLElement =>
    within(ribbon()).getByRole('button', { name: 'Confirmer la suppression' });

  it('should not be displayed while no site is selected', async () => {
    await setup();

    expect(screen.queryByRole('region', { name: RIBBON_NAME })).not.toBeInTheDocument();
  });

  it('should count the selected sites', async () => {
    const { select } = await setup();

    await select(1);
    expect(ribbon()).toHaveTextContent('1 site à supprimer');

    await select(3);
    expect(ribbon()).toHaveTextContent('3 sites à supprimer');
  });

  it('should start the deletion of the selected sites', async () => {
    const { facade, select, user } = await setup();
    await select(2);

    await user.click(confirmButton());

    expect(facade.deleteSelectedSites).toHaveBeenCalledOnce();
  });

  it('should refuse a selection above the batch delete limit', async () => {
    const { facade, select, user } = await setup();
    facade.tooManySelectedSites.set(true);
    await select(201);

    expect(confirmButton()).toBeDisabled();

    await user.hover(confirmButton());
    expect(await screen.findByRole('tooltip')).toHaveTextContent(TOO_MANY_SITES_TOOLTIP);
  });
});
