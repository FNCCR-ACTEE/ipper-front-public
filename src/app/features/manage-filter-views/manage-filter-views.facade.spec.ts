import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  SITES_VIEW_FILTERS_ENTITY,
  ViewFilters,
} from '@domains/view-filters/view-filters.model';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { ModalClose, ModalService } from '@shared/components/modal/modal.service';
import { DeleteFilteredViewComponent } from '@shared/components/table-toolbar/modals/delete-filtered-view/delete-filtered-view.component';
import { SaveFilteredViewComponent } from '@shared/components/table-toolbar/modals/save-filtered-view/save-filtered-view.component';
import { ManageFilterViewsFacade } from './manage-filter-views.facade';
import { MANAGE_FILTER_VIEWS_CONFIG } from './manage-filter-views.models';
import { ManageFilterViewsStore } from './manage-filter-views.store';
import { ManageFilterViewsModalComponent } from './ui/manage-filter-views-modal/manage-filter-views-modal.component';

const view = (id: string, isHidden = false): ViewFilters => ({
  id,
  name: `Vue ${id}`,
  icon: 'tag',
  opId: 'op-1',
  isHidden,
  position: 0,
  filters: { entity: SITES_VIEW_FILTERS_ENTITY, filters: [], sort: [] },
});

/** Une seule modale à la fois, comme `ModalService` : en ouvrir une résout la précédente. */
const modalServiceMock = () => {
  let pending: ((value: unknown) => void) | undefined;
  const results = new Map<unknown, unknown>();
  const service = {
    data: signal<unknown>(undefined),
    open: vi.fn(({ component }: { component: unknown }) => {
      pending?.(undefined);
      if (results.has(component)) return Promise.resolve(results.get(component));
      return new Promise((resolve) => (pending = resolve));
    }),
    close: vi.fn((event?: ModalClose<unknown>) => {
      const resolve = pending;
      pending = undefined;
      resolve?.(event?.value);
    }),
  };
  return {
    service,
    /** Réponse immédiate d'une sous-modale (renommer, dupliquer, supprimer). */
    answer: (component: unknown, value: unknown) => results.set(component, value),
    openedComponents: () =>
      service.open.mock.calls.map(([{ component }]) => component as unknown),
  };
};

describe('ManageFilterViewsFacade', () => {
  const setup = () => {
    const views = signal<ViewFilters[]>([view('a'), view('b', true), view('c')]);
    const modal = modalServiceMock();
    const viewFiltersStore = {
      update: vi.fn(async () => ({ status: 'success' })),
      create: vi.fn(async () => ({ status: 'success', value: view('d') })),
      delete: vi.fn(async () => ({ status: 'success' })),
      saveDisplay: vi.fn(async () => ({ status: 'success' })),
    };

    TestBed.configureTestingModule({
      providers: [
        ManageFilterViewsFacade,
        {
          provide: ManageFilterViewsStore,
          useValue: {
            views,
            viewFiltersById: computed(() =>
              Object.fromEntries(views().map((v) => [v.id, v])),
            ),
            viewNames: computed(() => views().map(({ name }) => name)),
          },
        },
        { provide: ViewFiltersStore, useValue: viewFiltersStore },
        { provide: ModalService, useValue: modal.service },
        {
          provide: MANAGE_FILTER_VIEWS_CONFIG,
          useValue: {
            entity: SITES_VIEW_FILTERS_ENTITY,
            countResults: (v: ViewFilters) => v.id.charCodeAt(0),
          },
        },
      ],
    });

    return {
      facade: TestBed.inject(ManageFilterViewsFacade),
      views,
      modal,
      viewFiltersStore,
    };
  };

  const flush = () => new Promise((resolve) => setTimeout(resolve));

  it('should list the views in the selector order, with their count and visibility', () => {
    const { facade } = setup();

    void facade.open();

    expect(facade.rows()).toEqual([
      { id: 'a', name: 'Vue a', count: 97, displayed: true },
      { id: 'b', name: 'Vue b', count: 98, displayed: false },
      { id: 'c', name: 'Vue c', count: 99, displayed: true },
    ]);
  });

  it('should save the position and visibility of every view when the order changed', async () => {
    const { facade, viewFiltersStore } = setup();
    const opened = facade.open();

    facade.move(2, 0);
    facade.setDisplayed('b', true);
    facade.setDisplayed('a', false);
    facade.confirm();
    await opened;

    expect(viewFiltersStore.saveDisplay).toHaveBeenCalledWith([
      { ...view('c'), position: 0, isHidden: false },
      { ...view('a'), position: 1, isHidden: true },
      { ...view('b'), position: 2, isHidden: false },
    ]);
  });

  it('should only save the views whose visibility changed when the order is the same', async () => {
    const { facade, viewFiltersStore } = setup();
    const opened = facade.open();

    facade.setDisplayed('b', true);
    facade.confirm();
    await opened;

    expect(viewFiltersStore.saveDisplay).toHaveBeenCalledWith([
      { ...view('b'), isHidden: false },
    ]);
  });

  it('should save nothing on « Terminer » without any change', async () => {
    const { facade, viewFiltersStore } = setup();
    const opened = facade.open();

    facade.confirm();
    await opened;

    expect(viewFiltersStore.saveDisplay).not.toHaveBeenCalled();
  });

  it('should save nothing on « Annuler » and start again from the saved state', async () => {
    const { facade, viewFiltersStore } = setup();
    const opened = facade.open();

    facade.move(0, 2);
    facade.cancel();
    await opened;

    expect(viewFiltersStore.saveDisplay).not.toHaveBeenCalled();
    void facade.open();
    expect(facade.rows().map(({ id }) => id)).toEqual(['a', 'b', 'c']);
  });

  it('should save nothing when the modal is closed with « Fermer »', async () => {
    const { facade, modal, viewFiltersStore } = setup();
    const opened = facade.open();

    facade.setDisplayed('a', false);
    modal.service.close();
    await opened;

    expect(viewFiltersStore.saveDisplay).not.toHaveBeenCalled();
  });

  it('should add a new view at the end, displayed', () => {
    const { facade, views } = setup();
    void facade.open();
    facade.move(2, 0);

    views.update((current) => [...current, view('d')]);

    expect(facade.rows().map(({ id, displayed }) => `${id}:${displayed}`)).toEqual([
      'c:true',
      'a:true',
      'b:false',
      'd:true',
    ]);
  });

  it('should rename a view then come back to the modal with the same draft', async () => {
    const { facade, modal, viewFiltersStore } = setup();
    modal.answer(SaveFilteredViewComponent, { name: 'Renommée', icon: 'tag' });
    void facade.open();
    facade.move(2, 0);

    facade.rename('a');
    await flush();

    expect(modal.service.open).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { viewFilterName: 'Vue a', viewFilterIcon: 'tag' },
      }),
    );
    expect(viewFiltersStore.update).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a', name: 'Renommée' }),
    );
    expect(modal.openedComponents()).toEqual([
      ManageFilterViewsModalComponent,
      SaveFilteredViewComponent,
      ManageFilterViewsModalComponent,
    ]);
    expect(facade.rows().map(({ id }) => id)).toEqual(['c', 'a', 'b']);
  });

  it('should duplicate a view with its filters, refusing an existing name', async () => {
    const { facade, modal, viewFiltersStore } = setup();
    modal.answer(SaveFilteredViewComponent, { name: 'Copie', icon: 'tag' });
    void facade.open();

    facade.duplicate('a');
    await flush();

    expect(modal.service.open).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          viewFilterName: 'Vue a',
          viewFilterIcon: 'tag',
          existingViewFilterNames: ['Vue a', 'Vue b', 'Vue c'],
        },
      }),
    );
    expect(viewFiltersStore.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Copie',
        filters: { entity: SITES_VIEW_FILTERS_ENTITY, filters: [], sort: [] },
      }),
    );
  });

  it('should delete a view only once confirmed', async () => {
    const { facade, modal, viewFiltersStore } = setup();
    modal.answer(DeleteFilteredViewComponent, undefined);
    void facade.open();

    facade.delete('a');
    await flush();
    expect(viewFiltersStore.delete).not.toHaveBeenCalled();

    modal.answer(DeleteFilteredViewComponent, true);
    facade.delete('a');
    await flush();
    expect(viewFiltersStore.delete).toHaveBeenCalledWith('a');
  });
});
