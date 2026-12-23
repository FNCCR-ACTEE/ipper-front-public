import { inputBinding, signal } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import { EnergieListCardComponent } from './energie-list-card.component';

describe('EnergieListCardComponent', () => {
  const siteWaterMeters = signal<unknown[]>([]);
  const facade = {
    canWritePdl: signal(true),
    siteWaterMeters,
    siteEnergyPdls: signal([]),
    waterMeterGroups: signal([]),
    pdlsGroupedByEnergie: signal([]),
    goToCreatePdl: vi.fn(),
    goToCreateWaterMeter: vi.fn(),
  };

  const render = async (kind: 'energy' | 'water'): Promise<HTMLElement> => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: IdentiteSiteFacade, useValue: facade },
      ],
    });
    const fixture = TestBed.createComponent(EnergieListCardComponent, {
      bindings: [inputBinding('kind', () => kind)],
    });
    await fixture.whenStable();
    return fixture.nativeElement;
  };
  const headerButton = (element: HTMLElement) =>
    element.querySelector<HTMLButtonElement>('[slot="actions"] button');

  beforeEach(() => {
    vi.clearAllMocks();
    siteWaterMeters.set([]);
  });

  it('should add a water meter from the empty state', async () => {
    const element = await render('water');

    element.querySelector<HTMLButtonElement>('ipper-site-empty-state button')?.click();

    expect(headerButton(element)).toBeNull();
    expect(facade.goToCreateWaterMeter).toHaveBeenCalledOnce();
  });

  it('should offer to add another water meter once the site has one', async () => {
    siteWaterMeters.set([{ id: 'eau-1' }]);
    const element = await render('water');

    headerButton(element)?.click();

    expect(facade.goToCreateWaterMeter).toHaveBeenCalledOnce();
  });

  it.each([[[]], [[{ id: 'eau-1' }]]])(
    'should show the water drop in the title with meters %j',
    async (meters) => {
      siteWaterMeters.set(meters);
      const element = await render('water');

      expect(element.querySelector('h2 actee-icon.water-drop')).not.toBeNull();
    },
  );

  it('should not offer to attach a delivery point when the site has none', async () => {
    const element = await render('energy');

    expect(element.querySelector('ipper-site-empty-state button')).toBeNull();
  });
});
