import { inputBinding } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { NavigationService } from '@core/navigation/navigation.service';
import { CreatePdlFacade } from '@features/create-pdl/create-pdl.facade';
import { CreationPdlPage } from './creation-pdl.page';

describe('CreationPdlPage', () => {
  const facade = { setFromSiteId: vi.fn(), setTypeEnergieSelected: vi.fn() };

  const render = async (params: Record<string, string>): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: NavigationService, useValue: {} },
      ],
    });
    TestBed.overrideComponent(CreationPdlPage, {
      set: {
        template: '',
        imports: [],
        providers: [{ provide: CreatePdlFacade, useValue: facade }],
      },
    });
    const fixture = TestBed.createComponent(CreationPdlPage, {
      bindings: Object.entries(params).map(([name, value]) =>
        inputBinding(name, () => value),
      ),
    });
    await fixture.whenStable();
  };

  beforeEach(() => vi.clearAllMocks());

  it('should prefill the site and the water energy from the URL', async () => {
    await render({ selectedSiteId: 'site-1', typeEnergie: 'eau' });

    expect(facade.setFromSiteId).toHaveBeenCalledWith('site-1');
    expect(facade.setTypeEnergieSelected).toHaveBeenCalledWith('eau');
  });

  it('should leave the energy to choose when the URL has none', async () => {
    await render({ selectedSiteId: 'site-1' });

    expect(facade.setTypeEnergieSelected).not.toHaveBeenCalled();
  });
});
