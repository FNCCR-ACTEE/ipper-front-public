import { computed, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { SitesFiltersFacade } from '../../sites-filters.facade';
import { SitesFiltersForm } from '../../sites-filters.form';
import { SitesFiltersState } from '../../sites-filters.models';
import { formModelToState } from '../../sites-filters.utils';
import { SitesFilterBarComponent } from './sites-filter-bar.component';

describe('SitesFilterBarComponent', () => {
  let fixture: ComponentFixture<SitesFilterBarComponent>;

  const facadeMock = (filtersForm: SitesFiltersForm) => ({
    canRead: signal(true),
    form: filtersForm.form,
    draftFilters: computed(() => formModelToState(filtersForm.model())),
    usageOptions: signal([{ value: 'ecole', label: 'École' }]),
    energySelectOptions: signal([]),
    communeOptions: signal([
      { value: 'Malakoff (92240)', label: 'Malakoff (92240)' },
      { value: 'Vincennes (94300)', label: 'Vincennes (94300)' },
    ]),
    niveauHpeOptions: signal([
      { value: NiveauHpe.Atteint, label: 'Bâtiment performant' },
    ]),
    resultsCount: signal(37),
    hasActiveFilters: signal(false),
    canSaveView: signal(false),
    patchDraftFilters: vi.fn((patch: Partial<SitesFiltersState>) =>
      filtersForm.patch(patch),
    ),
    clearFilters: vi.fn(),
    saveView: vi.fn(),
    close: vi.fn(),
  });
  let facade: ReturnType<typeof facadeMock>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [SitesFilterBarComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        SitesFiltersForm,
        {
          provide: SitesFiltersFacade,
          useFactory: () => (facade = facadeMock(TestBed.inject(SitesFiltersForm))),
        },
      ],
    });
    fixture = TestBed.createComponent(SitesFilterBarComponent);
    await fixture.whenStable();
  });

  // L'hôte porte `id="sites-filter-bar"`, qui écrase l'id racine posé par TestBed :
  // le nettoyage automatique ne retrouve plus l'élément, on le retire à la main.
  afterEach(() => fixture.nativeElement.remove());

  const stable = () => fixture.whenStable();
  const filterButton = (label: string) =>
    screen.getByRole('button', { name: new RegExp(`^${label}`) });

  it('should offer the five filters in order', () => {
    const labels = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll(
        '.sites-filter-bar__control > button',
      ),
    ).map((button) => button.textContent?.trim());

    expect(labels).toEqual([
      'Usage',
      'Énergie',
      'Commune',
      'Surface',
      'Performance énergétique',
    ]);
  });

  it('should list only the values given for a filter', async () => {
    filterButton('Commune').click();
    await stable();

    expect(
      screen.getAllByRole('option').map((option) => option.textContent?.trim()),
    ).toEqual(['Malakoff (92240)', 'Vincennes (94300)']);
  });

  it('should apply a checked value right away', async () => {
    filterButton('Commune').click();
    await stable();

    screen.getByRole('option', { name: /Malakoff/ }).click();
    await stable();

    expect(facade.patchDraftFilters).toHaveBeenCalledWith({
      communes: ['Malakoff (92240)'],
    });
  });

  it('should show the number of checked values in a badge', async () => {
    facade.patchDraftFilters({ communes: ['Malakoff (92240)', 'Vincennes (94300)'] });
    await stable();

    expect(filterButton('Commune').textContent).toContain('2');
  });

  it('should show the number of results', () => {
    expect(screen.getByRole('status').textContent).toContain('37 résultats');
  });

  it('should clear all the filters', async () => {
    const clearAll = () =>
      screen.getAllByRole('button', { name: /Tout effacer/ }).at(-1) as HTMLButtonElement;
    expect(clearAll()).toBeDisabled();

    facade.hasActiveFilters.set(true);
    await stable();
    clearAll().click();

    expect(facade.clearFilters).toHaveBeenCalledOnce();
  });

  it('should offer to save the view only when it can be created', async () => {
    expect(screen.queryByRole('button', { name: /Sauvegarder la vue/ })).toBeNull();

    facade.canSaveView.set(true);
    await stable();
    screen.getByRole('button', { name: /Sauvegarder la vue/ }).click();

    expect(facade.saveView).toHaveBeenCalledOnce();
  });

  it('should hide the bar on « × »', () => {
    screen.getByRole('button', { name: 'Masquer les filtres' }).click();

    expect(facade.close).toHaveBeenCalledOnce();
  });
});
