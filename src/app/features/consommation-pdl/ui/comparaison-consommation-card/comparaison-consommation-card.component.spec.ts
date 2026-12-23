import { Component, signal } from '@angular/core';
import { vi } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { PeriodSwitchComponent } from '@shared/components/period-switch/period-switch.component';
import { ComparaisonConsommationCardComponent } from './comparaison-consommation-card.component';
import { ComparaisonConsommationAnnuelleComponent } from './comparaison-consommation-annuelle/comparaison-consommation-annuelle.component';
import { ComparaisonConsommationMensuelleComponent } from './comparaison-consommation-mensuelle/comparaison-consommation-mensuelle.component';
import { ComparaisonLivraisonMensuelleComponent } from './comparaison-livraison-mensuelle/comparaison-livraison-mensuelle.component';

@Component({
  selector: 'ipper-comparaison-consommation-annuelle',
  template: '',
})
class ComparaisonAnnuelleStubComponent {}

@Component({
  selector: 'ipper-comparaison-consommation-mensuelle',
  template: '',
})
class ComparaisonMensuelleStubComponent {}

@Component({
  selector: 'ipper-comparaison-livraison-mensuelle',
  template: '',
})
class ComparaisonLivraisonMensuelleStubComponent {}

describe('ComparaisonConsommationCardComponent', () => {
  const annualTitle = signal(
    "Comparaison de la consommation annuelle d'électricité (en kWh)",
  );
  const mensuelleTitle = signal(
    "Comparaison de la consommation mensuelle d'électricité par année",
  );
  const isLivraison = signal(false);
  const isMonthlyViewAvailable = signal(true);
  const canSwitchChartUnit = signal(false);
  const energieFinaleKind = signal<'gaz' | 'reseau' | 'none'>('none');
  const equivalenceTooltip = signal<string | null>(null);
  const chartUnit = signal<'native' | 'kwh'>('native');
  const conversionCoefficient = signal<number | null | undefined>(9.97);
  const unitPdl = signal('kWh');
  const setChartUnit = vi.fn();

  let fixture: ComponentFixture<ComparaisonConsommationCardComponent>;

  beforeEach(async () => {
    isLivraison.set(false);
    isMonthlyViewAvailable.set(true);
    canSwitchChartUnit.set(false);
    energieFinaleKind.set('none');
    equivalenceTooltip.set(null);
    chartUnit.set('native');
    unitPdl.set('kWh');
    setChartUnit.mockReset();
    mensuelleTitle.set(
      "Comparaison de la consommation mensuelle d'électricité par année",
    );
    await TestBed.configureTestingModule({
      imports: [ComparaisonConsommationCardComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: ConsommationPdlFacade,
          useValue: {
            comparaisonTitle: annualTitle,
            comparaisonMensuelleTitle: mensuelleTitle,
            isLivraison,
            isMonthlyViewAvailable,
            canSwitchChartUnit,
            energieFinaleKind,
            equivalenceTooltip,
            chartUnit,
            conversionCoefficient,
            unitPdl,
            setChartUnit,
          },
        },
      ],
    })
      .overrideComponent(ComparaisonConsommationCardComponent, {
        remove: {
          imports: [
            ComparaisonConsommationAnnuelleComponent,
            ComparaisonConsommationMensuelleComponent,
            ComparaisonLivraisonMensuelleComponent,
          ],
        },
        add: {
          imports: [
            ComparaisonAnnuelleStubComponent,
            ComparaisonMensuelleStubComponent,
            ComparaisonLivraisonMensuelleStubComponent,
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ComparaisonConsommationCardComponent);
  });

  it('should render the annual title from the facade by default', async () => {
    await fixture.whenStable();
    const heading = fixture.nativeElement.querySelector('#comparaison-card-title');
    expect(heading.textContent).toContain("d'électricité (en kWh)");
  });

  it('should show the annual chart by default', async () => {
    await fixture.whenStable();
    expect(
      fixture.debugElement.query(By.directive(ComparaisonAnnuelleStubComponent)),
    ).toBeTruthy();
    expect(
      fixture.debugElement.query(By.directive(ComparaisonMensuelleStubComponent)),
    ).toBeNull();
  });

  it('should show the monthly chart when switching view', async () => {
    await fixture.whenStable();
    const mensuelleRadio = fixture.nativeElement.querySelector(
      'input[type="radio"]:not(:checked)',
    ) as HTMLInputElement;
    mensuelleRadio.click();
    await fixture.whenStable();

    expect(
      fixture.debugElement.query(By.directive(ComparaisonAnnuelleStubComponent)),
    ).toBeNull();
    expect(
      fixture.debugElement.query(By.directive(ComparaisonMensuelleStubComponent)),
    ).toBeTruthy();

    const heading = fixture.nativeElement.querySelector('#comparaison-card-title');
    expect(heading.textContent).toContain('mensuelle');
    expect(fixture.nativeElement.querySelector('.comparaison-card__info')).toBeTruthy();
  });

  it('should keep the annual chart and disable the monthly option on a livraison PDL', async () => {
    isLivraison.set(true);
    isMonthlyViewAvailable.set(false);
    await fixture.whenStable();

    const annuelleRadio = fixture.nativeElement.querySelector(
      'input[type="radio"][value="annuelle"]',
    ) as HTMLInputElement;
    const mensuelleRadio = fixture.nativeElement.querySelector(
      'input[type="radio"][value="mensuelle"]',
    ) as HTMLInputElement;
    mensuelleRadio.click();
    await fixture.whenStable();

    expect(annuelleRadio.checked).toBe(true);
    expect(mensuelleRadio.disabled).toBe(true);
    expect(
      fixture.debugElement.query(By.directive(ComparaisonAnnuelleStubComponent)),
    ).toBeTruthy();
    expect(
      fixture.debugElement.query(
        By.directive(ComparaisonLivraisonMensuelleStubComponent),
      ),
    ).toBeNull();
    expect(
      fixture.debugElement
        .query(By.directive(PeriodSwitchComponent))
        .componentInstance.monthlyDisabledHint(),
    ).toBe('Les consommations livrées ne sont visibles qu’annuellement.');
  });

  it('should fall back to the annual chart when the monthly view becomes unavailable', async () => {
    await fixture.whenStable();
    (
      fixture.nativeElement.querySelector(
        'input[type="radio"][value="mensuelle"]',
      ) as HTMLInputElement
    ).click();
    await fixture.whenStable();

    isMonthlyViewAvailable.set(false);
    await fixture.whenStable();

    expect(
      fixture.debugElement.query(By.directive(ComparaisonAnnuelleStubComponent)),
    ).toBeTruthy();
    expect(
      (
        fixture.nativeElement.querySelector(
          'input[type="radio"][value="annuelle"]',
        ) as HTMLInputElement
      ).checked,
    ).toBe(true);
  });

  it('should offer the unit switch and the coefficient tooltip on a convertible livraison', async () => {
    canSwitchChartUnit.set(true);
    unitPdl.set('L');
    equivalenceTooltip.set(
      '1 L de fioul = 9,97 kWh (coefficient de l’arrêté tertiaire).',
    );
    await fixture.whenStable();

    const select = fixture.nativeElement.querySelector('actee-select-input');
    expect(select?.textContent).toContain('L');
    const info = fixture.nativeElement.querySelector('.comparaison-card__coefficient');
    expect(info?.getAttribute('aria-label')).toBe('Coefficient appliqué');
  });

  it('should hide the unit switch and the coefficient tooltip on the monthly chart', async () => {
    canSwitchChartUnit.set(true);
    isMonthlyViewAvailable.set(true);
    unitPdl.set('L');
    equivalenceTooltip.set(
      '1 L de fioul = 9,97 kWh (coefficient de l’arrêté tertiaire).',
    );
    await fixture.whenStable();

    (
      fixture.nativeElement.querySelector(
        'input[type="radio"][value="mensuelle"]',
      ) as HTMLInputElement
    ).click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('actee-select-input')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('.comparaison-card__coefficient'),
    ).toBeNull();
    expect(
      fixture.debugElement.query(By.directive(ComparaisonMensuelleStubComponent)),
    ).toBeTruthy();
  });

  it('should keep the gas unit switch and the coefficient tooltip on the monthly chart', async () => {
    canSwitchChartUnit.set(true);
    energieFinaleKind.set('gaz');
    equivalenceTooltip.set(
      'Vos relevés sont en kWh PCS. La réglementation compte en kWh PCI.<br><br>1 kWh PCS = 0,9 kWh PCI.',
    );
    await fixture.whenStable();

    (
      fixture.nativeElement.querySelector(
        'input[type="radio"][value="mensuelle"]',
      ) as HTMLInputElement
    ).click();
    await fixture.whenStable();

    expect(
      fixture.nativeElement.querySelector('actee-select-input')?.textContent,
    ).toContain('kWh PCS');
    expect(
      fixture.nativeElement.querySelector('.comparaison-card__coefficient'),
    ).toBeTruthy();
  });

  it('should hide the unit switch when the livraison is already in kWh', async () => {
    canSwitchChartUnit.set(false);
    equivalenceTooltip.set(null);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('actee-select-input')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('.comparaison-card__coefficient'),
    ).toBeNull();
  });
});
