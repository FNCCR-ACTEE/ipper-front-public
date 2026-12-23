import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';

import { ApiBaseService } from '@core/services/api-base.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { StatutCollectivitesAdherentes } from '@domains/declarations-perimetre/declarations-perimetre.models';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import { DashboardTodoStore } from './dashboard-todo.store';
import {
  GetOpFavoriteListResponse,
  GetOpListResponse,
  OP,
  OpFavorite,
  TypeOP,
} from '../../../../domains/op/op.models';

describe('DashboardTodoStore', () => {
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
    ],
  };

  const opListResponseMock: GetOpListResponse = {
    organismes: [opParentMock],
  };

  const setup = (
    withUserId = false,
    statut: Partial<StatutCollectivitesAdherentes> | undefined = undefined,
  ) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(withUserId ? 'user-1' : null) },
        },
        { provide: DeclarationsPerimetreStore, useValue: { statut: signal(statut) } },
      ],
    });

    const store = TestBed.inject(DashboardTodoStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, httpTesting };
  };

  const flushResourceRequests = (
    httpTesting: HttpTestingController,
    favorites: OpFavorite[],
  ) => {
    const opReq = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('user-roles/mine')}?responseFormat=tree&parentsOnly=false`,
    );
    opReq.flush(opListResponseMock);

    const favoriteListResponse: GetOpFavoriteListResponse = {
      userId: 'user-1',
      favorites: favorites,
      total: favorites.length,
    };

    const favReq = httpTesting.expectOne(
      ApiBaseService.buildApiUrl('user-favorites/mine'),
    );
    favReq.flush(favoriteListResponse);
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('todoList', () => {
    it('should return favorites: true when opFavoriteEntities is empty', () => {
      const { store } = setup();

      expect(store.todoList()).toEqual({ favorites: true });
    });

    it('should hide the favorites todo while the collectivités adhérentes are not declared', () => {
      const { store } = setup(false, { declaree: false });

      expect(store.todoList()).toEqual({ favorites: false });
      expect(store.hasTodo()).toBe(false);
    });

    it('should keep the favorites todo for an OP without member collectivités', () => {
      const { store } = setup(false, { declaree: null });

      expect(store.todoList()).toEqual({ favorites: true });
    });

    it('should return favorites: false when opFavoriteEntities has items', async () => {
      const { store, httpTesting } = setup(true);

      // Trigger resource loading by allowing signal to emit
      await vi.runAllTimersAsync();

      const favorites: OpFavorite[] = [
        { id: 'op-child-1', nom: 'Child Alpha', children: [] },
      ];

      flushResourceRequests(httpTesting, favorites);
      await vi.runAllTimersAsync();

      expect(store.todoList()).toEqual({ favorites: false });
    });
  });

  describe('hasTodo', () => {
    it('should return true when there are no favorites', () => {
      const { store } = setup();

      expect(store.hasTodo()).toBe(true);
    });

    it('should return false when favorites exist', async () => {
      const { store, httpTesting } = setup(true);

      // Trigger resource loading by allowing signal to emit
      await vi.runAllTimersAsync();

      const favorites: OpFavorite[] = [
        { id: 'op-child-1', nom: 'Child Alpha', children: [] },
      ];

      flushResourceRequests(httpTesting, favorites);
      await vi.runAllTimersAsync();

      expect(store.hasTodo()).toBe(false);
    });
  });
});
