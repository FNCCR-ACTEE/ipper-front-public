import { signal } from '@angular/core';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import {
  CONSOMMATION_ANNUAL_STATUS,
  ConsommationAnnualResponse,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { HistoriqueConsommationAnnuelleComponent } from './historique-consommation-annuelle.component';

const annualConsommation = (
  overrides: Partial<ConsommationAnnualResponse>,
): ConsommationAnnualResponse => ({
  annee: 2023,
  quantite: 8022,
  statut: CONSOMMATION_ANNUAL_STATUS.FILLED,
  moisManquants: [],
  moisEnConflit: [],
  ...overrides,
});

const ITEMS = [
  annualConsommation({
    annee: 2024,
    statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
    moisManquants: [12],
  }),
  annualConsommation({
    annee: 2023,
    statut: CONSOMMATION_ANNUAL_STATUS.CONFLICT,
    moisEnConflit: [6, 7, 9],
  }),
  annualConsommation({
    annee: 2022,
    statut: CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
    moisManquants: [8, 9],
  }),
  annualConsommation({ annee: 2021 }),
];

describe('HistoriqueConsommationAnnuelleComponent', () => {
  let fixture: ComponentFixture<HistoriqueConsommationAnnuelleComponent>;
  let items: ReturnType<typeof signal<ConsommationAnnualResponse[]>>;
  let isLoading: ReturnType<typeof signal<boolean>>;

  const bodyRows = (): HTMLTableRowElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));

  const displayedYears = (): number[] =>
    [...items()].sort((a, b) => b.annee - a.annee).map((item) => item.annee);

  const rowFor = (annee: number): HTMLTableRowElement =>
    bodyRows()[displayedYears().indexOf(annee)];

  beforeEach(async () => {
    items = signal<ConsommationAnnualResponse[]>(ITEMS);
    isLoading = signal(false);

    await TestBed.configureTestingModule({
      imports: [HistoriqueConsommationAnnuelleComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: ConsommationPdlFacade,
          useValue: {
            unitPdl: signal('kWh'),
            energieFinaleKind: signal<'gaz' | 'reseau' | 'none'>('none'),
            equivalenceTooltip: signal<string | null>(null),
            annualConsommations: items,
            annualConsommationsIsLoading: isLoading,
            connectedDistributorLabel: signal('Enedis'),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HistoriqueConsommationAnnuelleComponent);
    await fixture.whenStable();
  });

  it('should render one row per year, sorted descending', () => {
    expect(bodyRows()).toHaveLength(ITEMS.length);
    expect(
      bodyRows().map((tableRow) => tableRow.querySelector('td')?.textContent?.trim()),
    ).toEqual(['2024', '2023', '2022', '2021']);
  });

  it('should badge a conflicting year and list the conflicting months', () => {
    const cells = rowFor(2023).querySelectorAll('td');

    expect(cells[2].textContent).toContain('Conflit');
    expect(cells[3].textContent?.trim()).toBe(
      'Juin, Juillet et Septembre : conflit Enedis',
    );
  });

  it('should render the detail label in the overflow-checked element', () => {
    for (const tableRow of bodyRows()) {
      const cell = tableRow.querySelectorAll('td')[3];
      const detail = cell.querySelector('.detail-cell__text');

      expect(detail).not.toBeNull();
      expect(detail?.textContent?.trim()).toBe(cell.textContent?.trim());
    }
  });

  it('should expose the conflict tooltip on the badge and to screen readers', () => {
    const badge = rowFor(2023).querySelector('actee-badge');
    const tooltip =
      "Voir l'historique des consommations en vue mensuelle pour plus de détails " +
      'et pour résoudre le(s) conflit(s).';

    expect(badge?.querySelector('.sr-only')?.textContent).toContain(tooltip);
  });

  it('should not expose a tooltip on the other statuses', () => {
    for (const annee of [2024, 2022, 2021]) {
      expect(rowFor(annee).querySelector('actee-badge .sr-only')).toBeNull();
    }
  });

  it('should highlight the conflicting and the incomplete rows', () => {
    expect(rowFor(2023).querySelectorAll('td.is-conflict')).toHaveLength(4);
    expect(rowFor(2022).querySelectorAll('td.is-incomplete')).toHaveLength(4);
    expect(
      rowFor(2021).querySelectorAll('td.is-conflict, td.is-incomplete'),
    ).toHaveLength(0);
  });

  it('should not render any action button on the annual rows', () => {
    for (const tableRow of bodyRows()) {
      expect(tableRow.querySelector('button')).toBeNull();
    }
  });

  it('should render an empty state instead of an empty table', async () => {
    items.set([]);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('actee-data-table')).toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-state')?.textContent).toContain(
      'Aucun historique annuel de consommation',
    );
  });

  it('should render a spinner while the annual resource is loading', async () => {
    items.set([]);
    isLoading.set(true);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('actee-spinner')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-state')).toBeNull();
  });
});
