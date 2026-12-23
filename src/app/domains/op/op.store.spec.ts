import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';

import { ApiBaseService } from '@core/services/api-base.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { avatarColor } from '@shared/tools/avatar-color.utils';
import { OpStore } from './op.store';
import {
  GetOpFavoriteListResponse,
  GetOpListResponse,
  OP,
  OpFavorite,
  TypeOP,
} from './op.models';

describe('OpStore', () => {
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
        nom: 'Child 1',
        children: [],
      },
      {
        id: 'op-child-2',
        typeOp: TypeOP.CC,
        nom: 'Child 2',
        children: [],
      },
    ],
  };

  const opListResponseMock: GetOpListResponse = {
    organismes: [opParentMock],
  };

  const favoritesMock: OpFavorite[] = [
    { id: 'op-child-1', nom: 'Child 1', children: [] },
    { id: 'op-child-2', nom: 'Child 2', children: [] },
  ];

  const favoriteListResponseMock: GetOpFavoriteListResponse = {
    userId: 'user-1',
    favorites: favoritesMock,
    total: 2,
  };

  const setup = (withUserId = false) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(withUserId ? 'user-1' : null) },
        },
      ],
    });

    const store = TestBed.inject(OpStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, httpTesting };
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
    it('should have null selectedOpId', () => {
      const { store } = setup();

      expect(store.selectedOpId()).toBeNull();
    });

    it('should have undefined opParent when no entities loaded', () => {
      const { store } = setup();

      expect(store.opParent()).toBeUndefined();
    });

    it('should have empty filterOp', () => {
      const { store } = setup();

      expect(store.filterOp()).toBe('');
    });

    it('should have empty filterFavorite', () => {
      const { store } = setup();

      expect(store.filterFavorite()).toBe('');
    });

    it('should have empty opFavoriteList entities', () => {
      const { store } = setup();

      expect(store.opFavoriteListEntities()).toEqual([]);
    });

    it('should have empty opList entities', () => {
      const { store } = setup();

      expect(store.opListEntities()).toEqual([]);
    });
  });

  describe('setSelectedOp', () => {
    it('should update the selectedOpId state', () => {
      const { store } = setup();

      store.setSelectedOp('op-123');

      expect(store.selectedOpId()).toBe('op-123');
    });

    it('should allow changing the selected op', () => {
      const { store } = setup();

      store.setSelectedOp('op-1');
      store.setSelectedOp('op-2');

      expect(store.selectedOpId()).toBe('op-2');
    });
  });

  describe('computed properties', () => {
    describe('selectedOpId', () => {
      it('should return the selectedOpId value', () => {
        const { store } = setup();

        store.setSelectedOp('op-123');

        expect(store.selectedOpId()).toBe('op-123');
      });

      it('should return null when no op is selected', () => {
        const { store } = setup();

        expect(store.selectedOpId()).toBeNull();
      });
    });

    describe('opParent', () => {
      it('should return undefined when no entities loaded', () => {
        const { store } = setup();

        expect(store.opParent()).toBeUndefined();
      });

      it('should return the parent op when entities are loaded', async () => {
        const { store, httpTesting } = setup(true);

        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        expect(store.opParent()).toEqual(opParentMock);
      });
    });

    describe('singleOp', () => {
      it('should return null when no entities loaded', () => {
        const { store } = setup();

        expect(store.singleOp()).toBeNull();
      });

      it('should return null when several OPs are loaded', async () => {
        const { store, httpTesting } = setup(true);

        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        expect(store.singleOp()).toBeNull();
      });

      it('should return the OP when exactly one OP is loaded', async () => {
        const singleOpMock: OP = {
          id: 'op-single',
          typeOp: TypeOP.COMMUNE,
          nom: 'Single OP',
          children: [],
        };
        const { store, httpTesting } = setup(true);

        await vi.runAllTimersAsync();
        httpTesting
          .expectOne(
            `${ApiBaseService.buildApiUrl('user-roles/mine')}?responseFormat=tree&parentsOnly=false`,
          )
          .flush({ organismes: [singleOpMock] });
        httpTesting
          .expectOne(ApiBaseService.buildApiUrl('user-favorites/mine'))
          .flush(favoriteListResponseMock);
        await vi.runAllTimersAsync();

        expect(store.singleOp()).toEqual(singleOpMock);
      });
    });

    describe('selectedOpData', () => {
      it('should return null when no op is selected', () => {
        const { store } = setup();

        expect(store.selectedOpData()).toBeNull();
      });

      it('should return undefined when selected op is not in entities', () => {
        const { store } = setup();

        store.setSelectedOp('non-existent-id');

        expect(store.selectedOpData()).toBeUndefined();
      });

      it('should return the selected op data when found', async () => {
        const { store, httpTesting } = setup(true);

        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        store.setSelectedOp('op-parent');

        expect(store.selectedOpData()).toEqual(opParentMock);
      });
    });

    describe('opFavoriteListLength', () => {
      it('should return 0 initially', () => {
        const { store } = setup();

        expect(store.opFavoriteListLength()).toBe(0);
      });

      it('should return the number of favorites when loaded', async () => {
        const { store, httpTesting } = setup(true);

        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        expect(store.opFavoriteListLength()).toBe(2);
      });
    });

    describe('opListOrderedByName', () => {
      it('should return empty array when no entities loaded', () => {
        const { store } = setup();

        expect(store.opListOrderedByName()).toEqual([]);
      });

      it('should return entities ordered by name', async () => {
        const { store, httpTesting } = setup(true);

        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        const orderedList = store.opListOrderedByName();
        expect(orderedList[0].nom).toBe('Child 1');
        expect(orderedList[1].nom).toBe('Child 2');
        expect(orderedList[2].nom).toBe('Parent OP');
      });
    });

    describe('selectedOpAcronym', () => {
      it('should return empty string when no op is selected', () => {
        const { store } = setup();

        expect(store.selectedOpAcronym()).toBe('');
      });

      it('should return initials of the selected op name', async () => {
        const { store, httpTesting } = setup(true);

        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        store.setSelectedOp('op-parent');

        expect(store.selectedOpAcronym()).toBe('P');
      });
    });

    describe('selectedOpColor', () => {
      it('should return the default color when no op is selected', () => {
        const { store } = setup();

        expect(store.selectedOpColor()).toBe(avatarColor(undefined));
      });

      it('should return the color of the selected op name', async () => {
        const { store, httpTesting } = setup(true);

        await vi.runAllTimersAsync();
        flushResourceRequests(httpTesting);
        await vi.runAllTimersAsync();

        store.setSelectedOp('op-parent');

        expect(store.selectedOpColor()).toBe(avatarColor(store.selectedOpData()?.nom));
      });
    });
  });

  describe('resource loading', () => {
    it('should load entities when userId is available', async () => {
      const { store, httpTesting } = setup(true);

      await vi.runAllTimersAsync();
      flushResourceRequests(httpTesting);
      await vi.runAllTimersAsync();

      expect(store.opListEntities().length).toBe(3);
      expect(store.opFavoriteListEntities()).toEqual(favoritesMock);
    });

    it('should not load entities when userId is not available', () => {
      const { store } = setup(false);

      expect(store.opListEntities()).toEqual([]);
      expect(store.opFavoriteListEntities()).toEqual([]);
    });
  });

  describe('saveFavorites', () => {
    it('should call the PUT API with the favorite list', async () => {
      const { store, httpTesting } = setup(true);

      await vi.runAllTimersAsync();
      flushResourceRequests(httpTesting);
      await vi.runAllTimersAsync();

      store.saveFavorites(['op-1', 'op-2']);

      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-favorites/mine'),
      );
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ opIds: ['op-1', 'op-2'] });
      req.flush({ success: true, addedCount: 2, deletedCount: 0 });
      await vi.runAllTimersAsync();

      const favReq = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-favorites/mine'),
      );
      favReq.flush(favoriteListResponseMock);
      await vi.runAllTimersAsync();
    });

    it('should refresh favorites after successful PUT', async () => {
      const { store, httpTesting } = setup(true);

      await vi.runAllTimersAsync();
      flushResourceRequests(httpTesting);
      await vi.runAllTimersAsync();

      store.saveFavorites(['op-1']);

      const patchReq = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-favorites/mine'),
      );
      patchReq.flush({ success: true, addedCount: 1, deletedCount: 0 });
      await vi.runAllTimersAsync();

      const newFavorites: OpFavorite[] = [{ id: 'op-1', nom: 'Op 1', children: [] }];
      const favReq = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-favorites/mine'),
      );
      favReq.flush({
        userId: 'user-1',
        favorites: newFavorites,
        total: 1,
      });
      await vi.runAllTimersAsync();

      expect(store.opFavoriteListEntities()).toEqual(newFavorites);
    });
  });
});
