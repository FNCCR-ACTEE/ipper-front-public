import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import type { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import {
  PDLS_VIEW_FILTERS_ENTITY,
  ViewFilters,
} from '@domains/view-filters/view-filters.model';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { ManageFilterViewsFacade } from '@features/manage-filter-views/manage-filter-views.facade';
import { ModalService } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { SortDirection } from '@shared/types/filter-sort.types';
import { pdlFiltersToConditions } from './pdl-filters.utils';
import { PdlListFacade } from './pdl-list.facade';
import { PdlListStore } from './pdl-list.store';

const pdl = (
  id: string,
  typeRattachement: PointDeLivraison['typeRattachement'],
  armoireNom: string | null = null,
) =>
  ({
    id,
    typeEnergie: 'electricite',
    pdlIdentifier: id,
    customIdentifier: null,
    lastDataUpdate: null,
    typeRattachement,
    armoire: armoireNom ? { id: 'a', nom: armoireNom, adressePrincipale: null } : null,
    distribution: { items: [] },
  }) as unknown as PointDeLivraison;

const SAVED_VIEW: ViewFilters = {
  id: 'v1',
  name: 'Éclairage',
  icon: 'tag',
  opId: 'op-1',
  filters: {
    entity: PDLS_VIEW_FILTERS_ENTITY,
    filters: pdlFiltersToConditions({
      typeEnergie: [],
      typeRattachement: ['armoire_eclairage'],
    }),
    sort: [
      { id: 'simple', category: 'Rattachement', direction: SortDirection.DESC, order: 0 },
    ],
  },
};
const SITES_VIEW: ViewFilters = {
  ...SAVED_VIEW,
  id: 'sites',
  filters: { filters: [], sort: [] },
};

describe('PdlListFacade', () => {
  const setup = ({ params = {} }: { params?: Record<string, string> } = {}) => {
    const views = signal<ViewFilters[]>([SAVED_VIEW, SITES_VIEW]);
    const pdlsStore = {
      pdlListEntities: signal([
        pdl('1', 'armoire_eclairage', 'Armoire du port'),
        pdl('2', 'armoire_eclairage'),
        pdl('3', 'sites_batiments'),
      ]),
      pdlListIsLoading: signal(false),
      typeEnergiesValue: signal([]),
      selectedPdlId: signal(null),
      exportLoading: signal(false),
      setSelectedPdl: vi.fn(),
      launchExport: vi.fn(async () => undefined),
    };
    const viewFiltersStore = {
      entities: views,
      isLoading: signal(false),
      create: vi.fn(async (view: ViewFilters) => {
        const value = { ...view, id: 'v2' };
        views.update((current) => [...current, value]);
        return { status: 'success', value };
      }),
    };
    const notification = { error: vi.fn() };
    const router = { navigate: vi.fn(async () => true) };

    TestBed.configureTestingModule({
      providers: [
        PdlListStore,
        PdlListFacade,
        { provide: PdlsStore, useValue: pdlsStore },
        { provide: ViewFiltersStore, useValue: viewFiltersStore },
        { provide: NotificationService, useValue: notification },
        { provide: Router, useValue: router },
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
        {
          provide: AuthenticationStore,
          useValue: {
            hasPermissions: () => true,
          },
        },
        { provide: NavigationService, useValue: { goTo: vi.fn(), navigate: vi.fn() } },
        { provide: ManageFilterViewsFacade, useValue: { open: vi.fn() } },
        {
          provide: ModalService,
          useValue: { open: vi.fn(async () => ({ name: 'Ma vue', icon: 'tag' })) },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(params) } },
        },
      ],
    });
    const facade = TestBed.inject(PdlListFacade);
    const ids = () =>
      facade
        .filteredPdlList()
        .map(({ id }) => id)
        .sort();
    return { facade, ids, views, pdlsStore, viewFiltersStore, notification, router };
  };

  it('should list every PDL at first, filters closed', () => {
    const { facade, ids } = setup();

    expect(ids()).toEqual(['1', '2', '3']);
    expect(facade.isFiltersBarOpen()).toBe(false);
  });

  it('should filter on the attachment requested in the URL, then remove it from the URL', () => {
    const { facade, ids, router } = setup({
      params: { typeRattachement: 'armoire_eclairage' },
    });

    expect(ids()).toEqual(['1', '2']);
    expect(facade.isFiltersBarOpen()).toBe(true);
    expect(router.navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { typeRattachement: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      }),
    );
  });

  it('should leave the URL alone without requested attachment', () => {
    expect(setup().router.navigate).not.toHaveBeenCalled();
  });

  it('should ignore an unknown attachment in the URL', () => {
    expect(setup({ params: { typeRattachement: 'xxx' } }).ids()).toEqual(['1', '2', '3']);
  });

  describe('views', () => {
    it('should offer only the PDL views, with their number of PDLs', () => {
      expect(setup().facade.viewOptions()).toEqual([
        { value: 'all', label: 'Tous mes points de livraison', count: 3 },
        { value: 'v1', label: 'Éclairage', count: 2 },
      ]);
    });

    it('should apply the filters and the sort of a view, then reset them', () => {
      const { facade, ids } = setup();

      facade.selectView('v1');
      expect(ids()).toEqual(['1', '2']);
      expect(facade.sortValue().active).toBe('Rattachement');

      facade.selectView('all');
      expect(ids()).toEqual(['1', '2', '3']);
      expect(facade.sortValue().active).toBe('Dernière donnée');
    });

    it('should save the current filters as a PDL view and select it', async () => {
      const { facade, viewFiltersStore } = setup();
      facade.patchFilters({ typeRattachement: ['sites_batiments'] });
      expect(facade.canCreateView()).toBe(true);

      await facade.saveView();
      TestBed.tick();

      expect(viewFiltersStore.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Ma vue',
          opId: 'op-1',
          filters: expect.objectContaining({ entity: PDLS_VIEW_FILTERS_ENTITY }),
        }),
      );
      expect(facade.selectedViewId()).toBe('v2');
      expect(facade.activeFilters().typeRattachement).toEqual(['sites_batiments']);
    });

    it('should notify a view that could not be saved', async () => {
      const { facade, viewFiltersStore, notification } = setup();
      viewFiltersStore.create.mockResolvedValue({ status: 'error' } as never);
      facade.patchFilters({ typeRattachement: ['sites_batiments'] });

      await facade.saveView();

      expect(notification.error).toHaveBeenCalledOnce();
      expect(facade.selectedViewId()).toBe('all');
    });

    it('should go back to all the PDLs when the selected view disappears', () => {
      const { facade, ids, views } = setup();
      facade.selectView('v1');
      TestBed.tick();

      views.set([]);
      TestBed.tick();

      expect(facade.selectedViewId()).toBe('all');
      expect(ids()).toEqual(['1', '2', '3']);
    });
  });

  describe('export', () => {
    it('should export the filters and the search of the displayed list', async () => {
      const { facade, ids, pdlsStore, notification } = setup();
      facade.patchFilters({ typeRattachement: ['armoire_eclairage'] });
      facade.setSearchQuery(' PORT ');
      expect(ids()).toEqual(['1']);

      await facade.downloadExport();

      expect(pdlsStore.launchExport).toHaveBeenCalledWith({
        typeEnergie: [],
        typeRattachement: ['armoire_eclairage'],
        search: 'PORT',
      });
      expect(notification.error).not.toHaveBeenCalled();
    });

    it('should notify a failed export', async () => {
      const { facade, pdlsStore, notification } = setup();
      pdlsStore.launchExport.mockRejectedValue(new Error('500'));

      await facade.downloadExport();

      expect(notification.error).toHaveBeenCalledOnce();
    });
  });
});
