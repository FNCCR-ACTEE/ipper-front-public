import { Component, input, signal } from '@angular/core';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import {
  ComboChartComponent,
  ComboChartData,
} from '@shared/components/combo-chart/combo-chart.component';
import { ComparaisonConsommationAnnuelleComponent } from './comparaison-consommation-annuelle.component';

@Component({
  selector: 'ipper-combo-chart',
  template: '',
})
class ComboChartStubComponent {
  readonly data = input<ComboChartData[]>([]);
  readonly barYAxisLabel = input('');
  readonly barSeriesUnit = input('');
  readonly categoryAlerts = input<string[]>([]);
  readonly categoryConflicts = input<string[]>([]);
  readonly categoryEmpties = input<string[]>([]);
  readonly tooltipFormatter = input<(params: unknown) => string>(() => '');
}

describe('ComparaisonConsommationAnnuelleComponent', () => {
  let fixture: ComponentFixture<ComparaisonConsommationAnnuelleComponent>;
  let chartData: ReturnType<typeof signal<ComboChartData[]>>;

  beforeEach(async () => {
    chartData = signal<ComboChartData[]>([]);

    await TestBed.configureTestingModule({
      imports: [ComparaisonConsommationAnnuelleComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: ConsommationPdlFacade,
          useValue: {
            unitPdl: signal('kWh'),
            chartSeriesUnit: signal('kWh'),
            comparaisonYAxisLabel: signal('Consommation en kWh'),
            annualChartData: chartData,
            annualChartCategoryAlerts: signal<string[]>([]),
            annualChartCategoryConflicts: signal<string[]>([]),
            annualChartCategoryEmpties: signal<string[]>([]),
            formatAnnualChartTooltip: () => '',
          },
        },
      ],
    })
      .overrideComponent(ComparaisonConsommationAnnuelleComponent, {
        remove: { imports: [ComboChartComponent] },
        add: { imports: [ComboChartStubComponent] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ComparaisonConsommationAnnuelleComponent);
    await fixture.whenStable();
  });

  it('should render an empty state when there is no annual data', () => {
    expect(fixture.nativeElement.querySelector('ipper-combo-chart')).toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-state')?.textContent).toContain(
      'Aucune donnée annuelle à comparer',
    );
  });

  it('should render the combo chart once annual data is available', async () => {
    chartData.set([
      { category: '2023', barSerie: 1200, lineSerie: 0, barItemColor: 'other-blossom' },
    ]);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('ipper-combo-chart')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-state')).toBeNull();
  });
});
