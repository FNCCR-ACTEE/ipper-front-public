import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { inputBinding, signal } from '@angular/core';
import {
  SITE_CHART_EMPTY_STATE,
  SiteChartEmptyState,
} from '../../consommation-site.utils';
import { ConsommationSiteEmptyStateComponent } from './consommation-site-empty-state.component';

describe('ConsommationSiteEmptyStateComponent', () => {
  const render = async (kind: SiteChartEmptyState): Promise<HTMLElement> => {
    await TestBed.configureTestingModule({
      imports: [ConsommationSiteEmptyStateComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();
    const fixture = TestBed.createComponent(ConsommationSiteEmptyStateComponent, {
      bindings: [inputBinding('kind', signal(kind))],
    });
    await fixture.whenStable();
    return fixture.nativeElement;
  };

  it('should show the consumption empty state of an energy tab', async () => {
    const element = await render(SITE_CHART_EMPTY_STATE.CONSOMMATION);

    expect(element.textContent).toContain('Aucune consommation enregistrée');
    expect(element.textContent).toContain('consommation mensuelle et annuelle');
  });

  it('should show the delivery empty state of a delivered energy tab', async () => {
    const element = await render(SITE_CHART_EMPTY_STATE.LIVRAISON);

    expect(element.textContent).toContain('Aucune livraison enregistrée');
    expect(element.textContent).toContain('Renseignez vos livraisons');
  });

  it('should show the annual consumption empty state of the water tab', async () => {
    const element = await render(SITE_CHART_EMPTY_STATE.WATER);

    expect(element.textContent).toContain('Aucune consommation enregistrée');
    expect(element.textContent).toContain('votre consommation annuelle.');
    expect(element.textContent).not.toContain('mensuelle');
  });
});
