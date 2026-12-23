import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  PERIOD_VIEW,
  PeriodView,
} from '@shared/components/period-switch/period-switch.model';
import { SelectOption } from '@shared/components/forms/select-input/select-input.component';
import { ConsommationSiteFacade } from '../../consommation-site.facade';
import { ConsommationSiteChartComponent } from './consommation-site-chart.component';

describe('ConsommationSiteChartComponent', () => {
  const chartTitlePrefix = signal('Consommation annuelle de fioul domestique en');
  const showChartUnitSwitch = signal(true);
  const chartUnit = signal<'native' | 'kwh'>('native');
  const chartUnitOptions = signal<SelectOption[]>([
    { value: 'native', label: 'L' },
    { value: 'kwh', label: 'kWh' },
  ]);
  const equivalenceTooltip = signal<string | null>('1 L de fioul = 9,97 kWh');
  const kwhExclusionMessage = signal<string | null>(null);
  const unitLabel = signal('L');
  const chartView = signal<PeriodView>(PERIOD_VIEW.ANNUELLE);
  const setChartUnit = vi.fn();

  let fixture: ComponentFixture<ConsommationSiteChartComponent>;

  beforeEach(async () => {
    chartTitlePrefix.set('Consommation annuelle de fioul domestique en');
    showChartUnitSwitch.set(true);
    chartUnit.set('native');
    chartUnitOptions.set([
      { value: 'native', label: 'L' },
      { value: 'kwh', label: 'kWh' },
    ]);
    equivalenceTooltip.set('1 L de fioul = 9,97 kWh');
    kwhExclusionMessage.set(null);
    unitLabel.set('L');
    chartView.set(PERIOD_VIEW.ANNUELLE);
    setChartUnit.mockReset();

    await TestBed.configureTestingModule({
      imports: [ConsommationSiteChartComponent],
      providers: [
        {
          provide: ConsommationSiteFacade,
          useValue: {
            chartView,
            isMonthlyViewAvailable: signal(false),
            isWaterTab: signal(false),
            selectChartView: vi.fn(),
            chartTitlePrefix,
            showChartUnitSwitch,
            chartUnit,
            chartUnitOptions,
            equivalenceTooltip,
            kwhExclusionMessage,
            unitLabel,
            yAxisLabel: signal('Consommation en L'),
            categories: signal([]),
            chartSeries: signal([]),
            groupedBarSeries: signal([]),
            annualChartData: signal([]),
            annualChartCategoryAlerts: signal([]),
            annualChartCategoryConflicts: signal([]),
            annualChartCategoryEmpties: signal([]),
            hasVisibleYears: signal(false),
            availableYears: signal([]),
            isYearVisible: () => false,
            isYearToggleBlocked: () => false,
            canResetYears: signal(false),
            toggleYear: vi.fn(),
            resetYears: vi.fn(),
            formatMensuelleTooltip: () => '',
            formatAnnualTooltip: () => '',
            activeTab: signal(null),
            setChartUnit,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConsommationSiteChartComponent);
    fixture.detectChanges();
  });

  it('shows the entered unit and kWh for fioul, with the coefficient', () => {
    const title = fixture.nativeElement.querySelector('h2')?.textContent ?? '';
    expect(title).toContain('Consommation annuelle de fioul domestique en');
    expect(fixture.nativeElement.querySelector('actee-select-input')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[aria-label="Coefficient appliqué"]'),
    ).not.toBeNull();
  });

  it('hides the switch and the coefficient for electricity', () => {
    chartTitlePrefix.set("Consommation mensuelle d'électricité en");
    showChartUnitSwitch.set(false);
    equivalenceTooltip.set(null);
    unitLabel.set('kWh');
    chartView.set(PERIOD_VIEW.MENSUELLE);
    fixture.detectChanges();

    const title = fixture.nativeElement.querySelector('h2')?.textContent ?? '';
    expect(title).toContain("Consommation mensuelle d'électricité en kWh");
    expect(fixture.nativeElement.querySelector('actee-select-input')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[aria-label="Coefficient appliqué"]'),
    ).toBeNull();
  });

  it('warns when delivery points are left out of the kWh total', () => {
    kwhExclusionMessage.set('1 PDL exclu faute de coefficient');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      '1 PDL exclu faute de coefficient',
    );
  });
});
