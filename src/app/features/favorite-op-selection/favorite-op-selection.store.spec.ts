import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { provideZonelessChangeDetection } from '@angular/core';

import { ApiBaseService } from '@core/services/api-base.service';
import { FavoriteOpSelectionStore } from './favorite-op-selection.store';
import { OpStore } from '../../domains/op/op.store';
import {
  GetOpFavoriteListResponse,
  GetOpListResponse,
  OP,
  OpFavorite,
  TypeOP,
} from '../../domains/op/op.models';

describe('FavoriteOpSelectionStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const opParentMock: OP = {
    id: 'op-parent',
    typeOp: TypeOP.COMMUNE,
    nom: 'Parent OP',
    children: [
      {
        id: 'op-child-1',
        typeOp: TypeOP.COMMUNE,
        nom: 'Child Alpha',
        children: [],
      },
      {
        id: 'op-child-2',
        typeOp: TypeOP.CC,
        nom: 'Child Beta',
        children: [],
      },
    ],
  };

  const opListResponseMock: GetOpListResponse = {
    organismes: [opParentMock],
  };

  const favoritesMock: OpFavorite[] = [
    { id: 'op-child-1', nom: 'Child Alpha', children: [] },
  ];

  const favoriteListResponseMock: GetOpFavoriteListResponse = {
    userId: 'user-1',
    favorites: favoritesMock,
    total: 1,
  };

  const setup = (withUserId = false) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideZonelessChangeDetection(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(withUserId ? 'user-1' : null) },
        },
      ],
    });

    const store = TestBed.inject(FavoriteOpSelectionStore);
    const opStore = TestBed.inject(OpStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, opStore, httpTesting };
  };

  const flushResourceRequests = (httpTesting: HttpTestingController) => {
    const opReq = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('user-roles/mine')}?responseFormat=tree&parentsOnly=false`,
    );
    opReq.flush(opListResponseMock);

    const favReq = httpTesting.expectOne(
      ApiBaseService.buildApiUrl('user-favorites/mine'),
    );
    favReq.flush(favoriteListResponseMock);
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('initial state', () => {
    it('should have empty searchQuery', () => {
      const { store } = setup();

      expect(store.searchQuery()).toBe('');
    });

    it('should have empty selectedFavoriteList', () => {
      const { store } = setup();

      expect(store.selectedFavoriteList()).toEqual([]);
    });

    it('should have isOpened set to false', () => {
      const { store } = setup();

      expect(store.isOpened()).toBe(false);
    });

    it('should have position set to left', () => {
      const { store } = setup();

      expect(store.position()).toBe('left');
    });
  });

  describe('setSearchQuery', () => {
    it('should update the search query', () => {
      const { store } = setup();

      store.setSearchQuery('test');

      expect(store.searchQuery()).toBe('test');
    });

    it('should allow clearing the search query', () => {
      const { store } = setup();

      store.setSearchQuery('test');
      store.setSearchQuery('');

      expect(store.searchQuery()).toBe('');
    });
  });

  describe('toggleOpFavoriteSelection', () => {
    it('should toggle isOpened from false to true', async () => {
      const { store } = setup();

      store.toggleOpFavoriteSelection();
      await vi.advanceTimersByTimeAsync(32);

      expect(store.isOpened()).toBe(true);
    });

    it('should toggle isOpened from true to false', async () => {
      const { store } = setup();

      store.toggleOpFavoriteSelection();
      await vi.advanceTimersByTimeAsync(32);
      store.toggleOpFavoriteSelection();
      await vi.advanceTimersByTimeAsync(32);

      expect(store.isOpened()).toBe(false);
    });

    it('should set position to left when provided', async () => {
      const { store } = setup();

      store.toggleOpFavoriteSelection('left');
      await vi.advanceTimersByTimeAsync(32);

      expect(store.position()).toBe('left');
    });

    it('should set position to right when provided', async () => {
      const { store } = setup();

      store.toggleOpFavoriteSelection('right');
      await vi.advanceTimersByTimeAsync(32);

      expect(store.position()).toBe('right');
    });

    it('should not change position when not provided', async () => {
      const { store } = setup();

      store.toggleOpFavoriteSelection('right');
      await vi.advanceTimersByTimeAsync(32);
      store.toggleOpFavoriteSelection();
      await vi.advanceTimersByTimeAsync(32);

      expect(store.position()).toBe('right');
    });

    it('should sync favorites when closing', async () => {
      const { store, httpTesting } = setup(true);
      await vi.runAllTimersAsync();
      flushResourceRequests(httpTesting);
      await vi.runAllTimersAsync();

      store.toggleOpFavoriteSelection();
      await vi.advanceTimersByTimeAsync(32);
      store.addFavorite('op-parent');
      store.toggleOpFavoriteSelection();
      await vi.advanceTimersByTimeAsync(32);

      expect(store.selectedFavoriteList()).toEqual(['op-child-1']);
    });
  });

  describe('addFavorite', () => {
    it('should add an op id to the selectedFavoriteList', () => {
      const { store } = setup();

      store.addFavorite('op-1');

      expect(store.selectedFavoriteList()).toEqual(['op-1']);
    });

    it('should append to existing favorites', () => {
      const { store } = setup();

      store.addFavorite('op-1');
      store.addFavorite('op-2');

      expect(store.selectedFavoriteList()).toEqual(['op-1', 'op-2']);
    });
  });

  describe('removeFavorite', () => {
    it('should remove an op id from the selectedFavoriteList', () => {
      const { store } = setup();

      store.addFavorite('op-1');
      store.addFavorite('op-2');
      store.removeFavorite('op-1');

      expect(store.selectedFavoriteList()).toEqual(['op-2']);
    });

    it('should do nothing if the id is not in the list', () => {
      const { store } = setup();

      store.addFavorite('op-1');
      store.removeFavorite('op-999');

      expect(store.selectedFavoriteList()).toEqual(['op-1']);
    });
  });

  describe('isFavorite', () => {
    it('should return true if op id is in selectedFavoriteList', () => {
      const { store } = setup();

      store.addFavorite('op-1');

      expect(store.isFavorite('op-1')).toBe(true);
    });

    it('should return false if op id is not in selectedFavoriteList', () => {
      const { store } = setup();

      expect(store.isFavorite('op-1')).toBe(false);
    });
  });

  describe('selectAll', () => {
    it('should select all op entities as favorites', async () => {
      const { store, httpTesting } = setup(true);
      await vi.runAllTimersAsync();
      flushResourceRequests(httpTesting);
      await vi.runAllTimersAsync();

      store.selectAll();

      expect(store.selectedFavoriteList()).toEqual([
        'op-parent',
        'op-child-1',
        'op-child-2',
      ]);
    });
  });

  describe('resetFavorites', () => {
    it('should clear the selectedFavoriteList', () => {
      const { store } = setup();

      store.addFavorite('op-1');
      store.addFavorite('op-2');
      store.resetFavorites();

      expect(store.selectedFavoriteList()).toEqual([]);
    });
  });

  describe('syncFavorites', () => {
    it('should sync selectedFavoriteList with opStore favorite entities', async () => {
      const { store, httpTesting } = setup(true);
      await vi.runAllTimersAsync();
      flushResourceRequests(httpTesting);
      await vi.runAllTimersAsync();

      store.syncFavorites();

      expect(store.selectedFavoriteList()).toEqual(['op-child-1']);
    });
  });

  describe('computed properties', () => {
    describe('opList', () => {
      it('should return all op entities ordered by name when searchQuery is empty', async () => {
        const { store, httpTesting } = setup(true);
        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        expect(store.opList()).toEqual([
          opParentMock.children[0],
          opParentMock.children[1],
          opParentMock,
        ]);
      });

      it('should filter op entities by search query', async () => {
        const { store, httpTesting } = setup(true);
        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        store.setSearchQuery('Alpha');

        expect(store.opList()).toEqual([opParentMock.children[0]]);
      });

      it('should return empty array when no op matches search query', async () => {
        const { store, httpTesting } = setup(true);
        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        store.setSearchQuery('NonExistent');

        expect(store.opList()).toEqual([]);
      });

      it('should be case insensitive', async () => {
        const { store, httpTesting } = setup(true);
        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        store.setSearchQuery('alpha');

        expect(store.opList()).toEqual([opParentMock.children[0]]);
      });
    });

    describe('userFavoritesLength', () => {
      it('should return 0 when no favorites are selected', () => {
        const { store } = setup();

        expect(store.userFavoritesLength()).toBe(0);
      });

      it('should return the number of selected favorites', () => {
        const { store } = setup();

        store.addFavorite('op-1');
        store.addFavorite('op-2');
        store.addFavorite('op-3');

        expect(store.userFavoritesLength()).toBe(3);
      });
    });

    describe('userFavorites', () => {
      it('should return the selectedFavoriteList', () => {
        const { store } = setup();

        store.addFavorite('op-1');
        store.addFavorite('op-2');

        expect(store.userFavorites()).toEqual(['op-1', 'op-2']);
      });
    });

    describe('parentOp', () => {
      it('should return the parent op from opStore', async () => {
        const { store, httpTesting } = setup(true);
        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        expect(store.parentOp()).toEqual(opParentMock);
      });

      it('should return undefined when no op list is loaded', () => {
        const { store } = setup();

        expect(store.parentOp()).toBeUndefined();
      });
    });

    describe('isAllFavoriteSelected', () => {
      it('should return false when no favorites are selected', async () => {
        const { store, httpTesting } = setup(true);
        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        store.resetFavorites();

        expect(store.isAllFavoriteSelected()).toBe(false);
      });

      it('should return false when only some favorites are selected', async () => {
        const { store, httpTesting } = setup(true);
        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        store.resetFavorites();
        store.addFavorite('op-child-1');

        expect(store.isAllFavoriteSelected()).toBe(false);
      });

      it('should return true when all op entities are selected as favorites', async () => {
        const { store, httpTesting } = setup(true);
        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        store.selectAll();

        expect(store.isAllFavoriteSelected()).toBe(true);
      });
    });
  });

  describe('saveFavoriteList', () => {
    it('should call saveFavorites on opStore and sync favorites', async () => {
      const { store, httpTesting } = setup(true);
      await vi.runAllTimersAsync();
      flushResourceRequests(httpTesting);
      await vi.runAllTimersAsync();

      store.resetFavorites();
      store.addFavorite('op-child-1');
      store.addFavorite('op-child-2');
      store.saveFavoriteList();

      const patchReq = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-favorites/mine'),
      );
      expect(patchReq.request.method).toBe('PUT');
      expect(patchReq.request.body).toEqual({ opIds: ['op-child-1', 'op-child-2'] });
      patchReq.flush({ success: true, addedCount: 2, deletedCount: 0 });
      await vi.runAllTimersAsync();

      const favReq = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-favorites/mine'),
      );
      favReq.flush({
        userId: 'user-1',
        favorites: [
          { id: 'op-child-1', nom: 'Child Alpha', children: [] },
          { id: 'op-child-2', nom: 'Child Beta', children: [] },
        ],
        total: 2,
      });
      await vi.runAllTimersAsync();

      expect(store.selectedFavoriteList()).toEqual(['op-child-1', 'op-child-2']);
    });
  });
});
