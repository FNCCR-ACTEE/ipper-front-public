import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { Site } from '@domains/sites/sites.models';
import { FilterCondition } from '@shared/types/filter-sort.types';
import { SitesFiltersFacade } from './sites-filters.facade';
import { SitesFiltersForm } from './sites-filters.form';
import { EMPTY_SITES_FILTERS } from './sites-filters.models';
import { SitesFiltersStore } from './sites-filters.store';
import { mapFiltersToConditions } from './sites-filters.utils';

const siteIn = (id: string, nomCommune: string, codePostal: string): Site =>
  ({
    id,
    usagePrincipal: 'autres',
    adressePrincipale: null,
    adresseManuelle: null,
    adresseImport: { label: '1, Rue A', nomCommune, codePostal },
  }) as Site;

describe('SitesFiltersFacade', () => {
  const setup = (initialConditions: FilterCondition[] = []) => {
    const filterConditions = signal<FilterCondition[]>(initialConditions);
    const headerFacade = {
      filterConditions,
      selectedFilter: signal<'all' | 'not-located' | 'custom'>('all'),
      canRead: signal(true),
      displayedSitesCount: signal(37),
      hasActiveFilters: signal(true),
      canCreateView: signal(true),
      setFilterConditions: vi.fn((conditions: FilterCondition[]) =>
        filterConditions.set(conditions),
      ),
      clearFilters: vi.fn(() => filterConditions.set([])),
      saveView: vi.fn(async () => undefined),
      closeFiltersBar: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        SitesFiltersFacade,
        SitesFiltersForm,
        { provide: SiteHeaderFacade, useValue: headerFacade },
        {
          provide: SitesFiltersStore,
          useValue: {
            allSites: signal([siteIn('s1', 'Malakoff', '92240')]),
            notLocatedSites: signal([siteIn('s2', 'Vincennes', '94300')]),
            energyTypesBySiteId: signal(new Map()),
            typeEnergies: signal([]),
          },
        },
      ],
    });

    const facade = TestBed.inject(SitesFiltersFacade);
    TestBed.tick();
    return { facade, headerFacade, filterConditions };
  };

  it('should expose the options and the state of the displayed table', () => {
    const { facade } = setup();

    expect(facade.communeOptions()).toEqual([
      { value: 'Malakoff (92240)', label: 'Malakoff (92240)' },
    ]);
    expect(facade.resultsCount()).toBe(37);
    expect(facade.hasActiveFilters()).toBe(true);
    expect(facade.canSaveView()).toBe(true);
  });

  it('should only offer the values of the displayed table', () => {
    const { facade, headerFacade } = setup();

    headerFacade.selectedFilter.set('not-located');

    expect(facade.communeOptions()).toEqual([
      { value: 'Vincennes (94300)', label: 'Vincennes (94300)' },
    ]);
  });

  it('should keep offering a ticked value that no site carries any more', () => {
    const { facade } = setup(
      mapFiltersToConditions({ ...EMPTY_SITES_FILTERS, communes: ['Lyon (69001)'] }),
    );

    expect(facade.communeOptions()).toEqual([
      { value: 'Lyon (69001)', label: 'Lyon (69001)' },
      { value: 'Malakoff (92240)', label: 'Malakoff (92240)' },
    ]);
  });

  it('should start from the filters applied to the displayed table', () => {
    const { facade } = setup(
      mapFiltersToConditions({ ...EMPTY_SITES_FILTERS, communes: ['Malakoff (92240)'] }),
    );

    expect(facade.draftFilters().communes).toEqual(['Malakoff (92240)']);
  });

  it('should apply the draft filters to the displayed table', () => {
    const { facade, headerFacade } = setup();

    facade.patchDraftFilters({ communes: ['Malakoff (92240)'] });
    TestBed.tick();

    expect(headerFacade.setFilterConditions).toHaveBeenLastCalledWith(
      mapFiltersToConditions({ ...EMPTY_SITES_FILTERS, communes: ['Malakoff (92240)'] }),
    );
  });

  it('should follow the filters applied to the displayed table', () => {
    const { facade, filterConditions } = setup();

    filterConditions.set(
      mapFiltersToConditions({ ...EMPTY_SITES_FILTERS, usages: ['ecole'] }),
    );
    TestBed.tick();

    expect(facade.draftFilters().usages).toEqual(['ecole']);
  });

  it('should not apply an invalid surface range', () => {
    const { facade, headerFacade } = setup();

    facade.patchDraftFilters({ surfaceMin: 5000, surfaceMax: 440 });
    TestBed.tick();

    expect(headerFacade.setFilterConditions).not.toHaveBeenCalled();
  });

  it('should also clear an invalid surface range on « Tout effacer »', () => {
    const { facade, headerFacade } = setup();
    facade.patchDraftFilters({ surfaceMin: 5000, surfaceMax: 440 });
    TestBed.tick();

    facade.clearFilters();
    TestBed.tick();

    expect(headerFacade.clearFilters).toHaveBeenCalledOnce();
    expect(facade.draftFilters()).toEqual(EMPTY_SITES_FILTERS);
    expect(facade.form().invalid()).toBe(false);
  });

  it('should save the view and close the bar through the header', () => {
    const { facade, headerFacade } = setup();

    facade.saveView();
    facade.close();

    expect(headerFacade.saveView).toHaveBeenCalledOnce();
    expect(headerFacade.closeFiltersBar).toHaveBeenCalledOnce();
  });
});
