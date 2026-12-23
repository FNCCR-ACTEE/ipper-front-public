import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { OpStore } from '@domains/op/op.store';
import { SiteStore } from '@domains/sites/sites.store';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { ModalService } from '@shared/components/modal/modal.service';
import { SaveFilteredViewComponent } from '@shared/components/table-toolbar/modals/save-filtered-view/save-filtered-view.component';
import {
  SITES_VIEW_FILTERS_ENTITY,
  ViewFilters,
} from '@domains/view-filters/view-filters.model';
import { ManageFilterViewsFacade } from '@features/manage-filter-views/manage-filter-views.facade';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import { normalizeSitesFilterConditions } from '@features/sites-filters/sites-filters.utils';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import {
  FilterCondition,
  NumberFilterRelation,
  SortCondition,
  SortDirection,
} from '@shared/types/filter-sort.types';
import { NOT_LOCATED_EDIT_MESSAGE } from './site-header.models';
import { SiteHeaderFacade } from './site-header.facade';
import { SiteHeaderStore } from './site-header.store';

const CONDITION: FilterCondition = {
  id: 'c1',
  category: 'Surface',
  relation: NumberFilterRelation.GREATER_THAN,
  value: 100,
};
const SORT: SortCondition = {
  id: 's1',
  category: 'Sites',
  direction: SortDirection.ASC,
  order: 0,
};

const tableStoreMock = (count: number) => {
  const searchQuery = signal('');
  const filters = signal<FilterCondition[]>([]);
  return {
    searchQuery,
    filters,
    filteredSitesLength: signal(count),
    filteredSiteIds: signal<string[]>([]),
    hasActiveFilters: signal(false),
    canRead: signal(true),
    sorts: signal<SortCondition[]>([SORT]),
    setSearchQuery: vi.fn((query: string) => searchQuery.set(query)),
    setFilterConditions: vi.fn((conditions: FilterCondition[]) =>
      filters.set(conditions),
    ),
    setSortConditions: vi.fn(),
  };
};

const savedView = (id: string): ViewFilters => ({
  id,
  name: `Vue ${id}`,
  icon: 'tag',
  opId: 'op-1',
  filters: { entity: SITES_VIEW_FILTERS_ENTITY, filters: [CONDITION], sort: [SORT] },
});

describe('SiteHeaderFacade', () => {
  const setup = () => {
    const located = tableStoreMock(10);
    const notLocated = tableStoreMock(3);
    const sitesViewFilters = signal<ViewFilters[]>([savedView('v1')]);
    const inventoryLength = signal(13);
    const isViewFiltersLoading = signal(false);
    const isSitesLoading = signal(false);
    const hasSitesNotLocated = signal(true);
    const onMap = signal(false);
    let canLeaveEditMode = true;
    const editFacade = {
      isEditMode: signal(false),
      showBanner: signal(false),
      saveState: signal('idle'),
      minutesSinceLastSave: signal<number | null>(null),
      canWrite: signal(true),
      canEdit: signal(true),
      enterEditMode: vi.fn(),
      exitEditMode: vi.fn(async () => canLeaveEditMode),
    };
    const navigation = {
      isRouteActive: vi.fn(() => onMap()),
      navigate: vi.fn(),
      goTo: vi.fn(),
    };
    const siteStore = { launchExport: vi.fn() };
    let modalResult: { name: string; icon: string } | undefined = {
      name: 'Écoles au fioul',
      icon: 'tag',
    };
    const modalService = { open: vi.fn(async () => modalResult) };
    const viewFiltersStore = {
      create: vi.fn(async () => ({ status: 'success', value: savedView('v2') })),
    };
    const manageFilterViewsFacade = { open: vi.fn(async () => undefined) };

    TestBed.configureTestingModule({
      providers: [
        SiteHeaderFacade,
        {
          provide: SiteHeaderStore,
          useValue: {
            tableStores: { located, notLocated },
            filterList: signal([
              { value: 'all', label: 'Tous mes sites' },
              { value: 'not-located', label: 'Sites non localisés' },
              { value: 'v1', label: 'Vue v1' },
            ]),
            sitesViewFilters,
            displayedSitesViewFilters: sitesViewFilters,
            isViewFiltersLoading,
            isSitesLoading,
            hasSitesNotLocated,
            inventoryLength,
          },
        },
        { provide: SiteTableEditFacade, useValue: editFacade },
        { provide: NavigationService, useValue: navigation },
        { provide: SiteStore, useValue: siteStore },
        { provide: ModalService, useValue: modalService },
        { provide: ViewFiltersStore, useValue: viewFiltersStore },
        { provide: ManageFilterViewsFacade, useValue: manageFilterViewsFacade },
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
      ],
    });

    return {
      facade: TestBed.inject(SiteHeaderFacade),
      located,
      notLocated,
      inventoryLength,
      sitesViewFilters,
      isViewFiltersLoading,
      isSitesLoading,
      hasSitesNotLocated,
      onMap,
      editFacade,
      navigation,
      siteStore,
      modalService,
      viewFiltersStore,
      manageFilterViewsFacade,
      cancelModal: () => (modalResult = undefined),
      refuseLeavingEditMode: () => (canLeaveEditMode = false),
    };
  };

  it('should start on « Tous mes sites » and read the located table', () => {
    const { facade, located } = setup();
    located.searchQuery.set('école');

    expect(facade.selectedFilter()).toBe('all');
    expect(facade.searchQuery()).toBe('école');
    expect(facade.displayedSitesCount()).toBe(10);
  });

  it('should expose the inventory length whatever the selected filter', async () => {
    const { facade, inventoryLength } = setup();

    expect(facade.inventoryLength()).toBe(13);

    await facade.selectFilter('not-located');
    expect(facade.inventoryLength()).toBe(13);

    inventoryLength.set(0);
    expect(facade.inventoryLength()).toBe(0);
  });

  describe('selectFilter', () => {
    it('should switch to the not-located table after leaving edit mode', async () => {
      const { facade, located, notLocated, editFacade } = setup();

      expect(await facade.selectFilter('not-located')).toBe(true);

      expect(editFacade.exitEditMode).toHaveBeenCalledOnce();
      expect(facade.selectedFilter()).toBe('not-located');
      expect(facade.displayedSitesCount()).toBe(3);
      expect(notLocated.setFilterConditions).toHaveBeenCalledWith([]);
      expect(located.setFilterConditions).toHaveBeenCalledWith([]);
    });

    it('should clear the search of the table left behind', async () => {
      const { facade, located, notLocated } = setup();
      await facade.selectFilter('not-located');
      facade.setSearchQuery('mairie');

      await facade.selectFilter('all');

      expect(notLocated.searchQuery()).toBe('');
      expect(located.setSearchQuery).toHaveBeenCalledWith('');
    });

    it('should keep the selection when leaving edit mode is refused', async () => {
      const { facade, notLocated, refuseLeavingEditMode } = setup();
      refuseLeavingEditMode();

      expect(await facade.selectFilter('not-located')).toBe(false);

      expect(facade.selectedFilterId()).toBe('all');
      expect(notLocated.setFilterConditions).not.toHaveBeenCalled();
    });

    it('should apply the filters and sorts of a saved view to the located table', async () => {
      const { facade, located, editFacade } = setup();

      await facade.selectFilter('v1');

      expect(editFacade.exitEditMode).not.toHaveBeenCalled();
      expect(facade.selectedFilter()).toBe('custom');
      expect(located.setFilterConditions).toHaveBeenCalledWith(
        normalizeSitesFilterConditions([CONDITION]),
      );
      expect(located.setSortConditions).toHaveBeenCalledWith([SORT]);
    });

    it.each([null, 'all'])('should do nothing for %s', async (value) => {
      const { facade, located } = setup();

      expect(await facade.selectFilter(value)).toBe(true);

      expect(located.setFilterConditions).not.toHaveBeenCalled();
    });
  });

  describe('search and filters', () => {
    it('should send the search and the filters to the displayed table', async () => {
      const { facade, located, notLocated } = setup();
      await facade.selectFilter('not-located');

      facade.setSearchQuery('mairie');
      facade.setFilterConditions([CONDITION]);

      expect(notLocated.setSearchQuery).toHaveBeenCalledWith('mairie');
      expect(facade.filterConditions()).toEqual([CONDITION]);
      // Le tableau quitté voit seulement sa recherche vidée, jamais celle du tableau affiché
      expect(located.setSearchQuery).not.toHaveBeenCalledWith('mairie');
    });

    it('should allow creating a view only from a default filter with filters applied', async () => {
      const { facade } = setup();
      expect(facade.canCreateView()).toBe(false);

      facade.setFilterConditions([CONDITION]);
      expect(facade.canCreateView()).toBe(true);

      await facade.selectFilter('v1');
      expect(facade.canCreateView()).toBe(false);
    });
  });

  describe('edit mode', () => {
    it('should refuse edition on « Sites non localisés » and explain why', async () => {
      const { facade } = setup();
      expect(facade.canEdit()).toBe(true);
      expect(facade.editDisabledReason()).toBeNull();

      await facade.selectFilter('not-located');

      expect(facade.canEdit()).toBe(false);
      expect(facade.editDisabledReason()).toBe(NOT_LOCATED_EDIT_MESSAGE);
    });

    it('should explain the missing permission first', () => {
      const { facade, editFacade } = setup();

      editFacade.canWrite.set(false);

      expect(facade.editDisabledReason()).toBe(NO_PERMISSION_MESSAGE);
    });

    it('should go back to the table before entering edition from the map', () => {
      const { facade, onMap, navigation, editFacade } = setup();
      onMap.set(true);

      facade.enterEditMode();

      expect(navigation.navigate).toHaveBeenCalledWith([IpperRoutes.SITES]);
      expect(editFacade.enterEditMode).toHaveBeenCalledOnce();
    });

    it('should not enter edition when it is not allowed', () => {
      const { facade, editFacade } = setup();
      editFacade.canEdit.set(false);

      facade.enterEditMode();

      expect(editFacade.enterEditMode).not.toHaveBeenCalled();
    });

    it('should delegate leaving edition', async () => {
      const { facade, editFacade } = setup();

      await facade.exitEditMode();

      expect(editFacade.exitEditMode).toHaveBeenCalledOnce();
    });
  });

  describe('filters bar', () => {
    it('should toggle the bar without touching the applied filters', () => {
      const { facade, located } = setup();
      facade.setFilterConditions([CONDITION]);

      facade.toggleFiltersBar();
      expect(facade.isFiltersBarOpen()).toBe(true);

      facade.toggleFiltersBar();
      expect(facade.isFiltersBarOpen()).toBe(false);

      facade.toggleFiltersBar();
      facade.closeFiltersBar();
      expect(facade.isFiltersBarOpen()).toBe(false);
      expect(located.filters()).toEqual([CONDITION]);
    });

    it('should flag the applied filters and clear them all', () => {
      const { facade, located } = setup();
      expect(facade.hasActiveFilters()).toBe(false);

      facade.setFilterConditions([CONDITION]);
      expect(facade.hasActiveFilters()).toBe(true);

      facade.clearFilters();
      expect(located.setFilterConditions).toHaveBeenLastCalledWith([]);
      expect(facade.hasActiveFilters()).toBe(false);
    });
  });

  describe('saveView', () => {
    it('should save the filters and sorts of the displayed table then select the view', async () => {
      const { facade, modalService, viewFiltersStore, sitesViewFilters } = setup();
      facade.setFilterConditions([CONDITION]);
      // La liste des vues est rechargée après la création
      sitesViewFilters.update((views) => [...views, savedView('v2')]);

      await facade.saveView();

      expect(modalService.open).toHaveBeenCalledWith(
        expect.objectContaining({ component: SaveFilteredViewComponent }),
      );
      expect(viewFiltersStore.create).toHaveBeenCalledWith({
        name: 'Écoles au fioul',
        icon: 'tag',
        opId: 'op-1',
        id: '',
        filters: {
          entity: SITES_VIEW_FILTERS_ENTITY,
          filters: [CONDITION],
          sort: [SORT],
        },
      });
      expect(facade.selectedFilterId()).toBe('v2');
    });

    it('should show a view saved from « Sites non localisés » in the located table', async () => {
      const { facade, located, notLocated } = setup();
      await facade.selectFilter('not-located');
      facade.setFilterConditions([CONDITION]);

      // La liste des vues est encore en rechargement : la vue n'y figure pas
      await facade.saveView();

      expect(facade.selectedFilterId()).toBe('v2');
      expect(located.setFilterConditions).toHaveBeenLastCalledWith(
        normalizeSitesFilterConditions([CONDITION]),
      );
      expect(located.setSortConditions).toHaveBeenLastCalledWith([SORT]);
      expect(notLocated.setFilterConditions).toHaveBeenLastCalledWith([]);
    });

    it('should save nothing when the modal is cancelled', async () => {
      const { facade, viewFiltersStore, cancelModal } = setup();
      cancelModal();

      await facade.saveView();

      expect(viewFiltersStore.create).not.toHaveBeenCalled();
      expect(facade.selectedFilterId()).toBe('all');
    });

    it('should open the same modal from « Créer une vue »', () => {
      const { facade, modalService } = setup();

      facade.createView();

      expect(modalService.open).toHaveBeenCalledOnce();
    });
  });

  describe('manageViews', () => {
    it('should open « Gérer mes vues sauvegardées »', () => {
      const { facade, manageFilterViewsFacade } = setup();

      facade.manageViews();

      expect(manageFilterViewsFacade.open).toHaveBeenCalled();
    });
  });

  describe('tabs', () => {
    it('should leave edit mode and keep the filters when going to the map', async () => {
      const { facade, editFacade, navigation } = setup();
      await facade.selectFilter('v1');
      facade.setSearchQuery('école');

      expect(await facade.goToMap()).toBe(true);

      expect(editFacade.exitEditMode).toHaveBeenCalledOnce();
      expect(facade.selectedFilterId()).toBe('v1');
      expect(facade.filterConditions()).toEqual(
        normalizeSitesFilterConditions([CONDITION]),
      );
      expect(facade.searchQuery()).toBe('école');
      expect(navigation.navigate).toHaveBeenCalledWith([
        IpperRoutes.SITES,
        IpperRoutes.CARTE,
      ]);
    });

    it('should stay on the tab when leaving edit mode is refused', async () => {
      const { facade, navigation, refuseLeavingEditMode } = setup();
      await facade.selectFilter('v1');
      refuseLeavingEditMode();

      expect(await facade.goToMap()).toBe(false);

      expect(facade.selectedFilterId()).toBe('v1');
      expect(navigation.navigate).not.toHaveBeenCalled();
    });

    it('should do nothing when the tab is already displayed', async () => {
      const { facade, navigation, editFacade } = setup();

      expect(await facade.goToTable()).toBe(true);

      expect(editFacade.exitEditMode).not.toHaveBeenCalled();
      expect(navigation.navigate).not.toHaveBeenCalled();
    });
  });

  describe('when the selected view disappears', () => {
    it('should go back to « Tous mes sites » and clear the view filters', async () => {
      const { facade, located, sitesViewFilters } = setup();
      await facade.selectFilter('v1');

      sitesViewFilters.set([]);
      TestBed.tick();

      expect(facade.selectedFilterId()).toBe('all');
      expect(located.setFilterConditions).toHaveBeenLastCalledWith([]);
    });

    it('should wait for the views to be loaded', async () => {
      const { facade, sitesViewFilters, isViewFiltersLoading } = setup();
      await facade.selectFilter('v1');

      isViewFiltersLoading.set(true);
      sitesViewFilters.set([]);
      TestBed.tick();

      expect(facade.selectedFilterId()).toBe('v1');
    });
  });

  describe('on the map', () => {
    it('should not offer « Sites non localisés »', () => {
      const { facade, onMap } = setup();
      expect(facade.filterList().map(({ value }) => value)).toContain('not-located');

      onMap.set(true);

      expect(facade.filterList().map(({ value }) => value)).toEqual(['all', 'v1']);
    });

    it('should go back to « Tous mes sites » when « Sites non localisés » was selected', async () => {
      const { facade, onMap } = setup();
      await facade.selectFilter('not-located');

      onMap.set(true);
      TestBed.tick();

      expect(facade.selectedFilterId()).toBe('all');
    });
  });

  describe('when no site is left to locate', () => {
    it('should go back to « Tous mes sites »', async () => {
      const { facade, hasSitesNotLocated } = setup();
      await facade.selectFilter('not-located');

      hasSitesNotLocated.set(false);
      TestBed.tick();

      expect(facade.selectedFilterId()).toBe('all');
    });

    it('should wait for the sites to be loaded', async () => {
      const { facade, hasSitesNotLocated, isSitesLoading } = setup();
      await facade.selectFilter('not-located');

      isSitesLoading.set(true);
      hasSitesNotLocated.set(false);
      TestBed.tick();

      expect(facade.selectedFilterId()).toBe('not-located');
    });
  });

  it('should expose the sites displayed by the active table', async () => {
    const { facade, located, notLocated } = setup();
    located.filteredSiteIds.set(['a']);
    notLocated.filteredSiteIds.set(['b']);
    notLocated.hasActiveFilters.set(true);

    expect(facade.displayedSiteIds()).toEqual(['a']);
    expect(facade.isNarrowed()).toBe(false);

    await facade.selectFilter('not-located');

    expect(facade.displayedSiteIds()).toEqual(['b']);
    expect(facade.isNarrowed()).toBe(true);
  });

  it('should export the sites and open the site creation', () => {
    const { facade, siteStore, navigation } = setup();

    facade.downloadExport();
    facade.createSite();

    expect(siteStore.launchExport).toHaveBeenCalledOnce();
    expect(navigation.goTo).toHaveBeenCalledWith(IpperRoutes.SITE_CREATION);
  });
});
