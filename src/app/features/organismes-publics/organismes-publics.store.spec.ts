import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { OpStore } from '@domains/op/op.store';
import { OP, OpFavorite, TypeOP } from '@domains/op/op.models';
import { OrganismesPublicsStore } from './organismes-publics.store';

describe('OrganismesPublicsStore', () => {
  const mockOpList: OP[] = [
    { id: '1', nom: 'Organisation Alpha', typeOp: TypeOP.COMMUNE, children: [] },
    { id: '2', nom: 'Organisation Beta', typeOp: TypeOP.CC, children: [] },
    { id: '3', nom: 'Test Org', typeOp: TypeOP.CU, children: [] },
  ];

  const mockFavorites: OpFavorite[] = [
    { id: '1', nom: 'Organisation Alpha', children: [] },
    { id: '2', nom: 'Organisation Beta', children: [] },
  ];

  const createOpStoreMock = (
    overrides: {
      opFavoriteListLength?: number;
      opList?: OP[];
      favorites?: OpFavorite[];
    } = {},
  ) => ({
    opFavoriteListLength: signal(overrides.opFavoriteListLength ?? 0),
    opListEntities: signal(overrides.opList ?? mockOpList),
    opFavoriteListEntities: signal(overrides.favorites ?? mockFavorites),
  });

  const setup = (opStoreOverrides: Parameters<typeof createOpStoreMock>[0] = {}) => {
    const opStoreMock = createOpStoreMock(opStoreOverrides);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        OrganismesPublicsStore,
        { provide: OpStore, useValue: opStoreMock },
      ],
    });

    const store = TestBed.inject(OrganismesPublicsStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, opStoreMock, httpTesting };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('initial state', () => {
    it('should have searchQuery as empty string', () => {
      const { store } = setup();

      expect(store.searchQuery()).toBe('');
    });
  });

  describe('setSearchQuery', () => {
    it('should update searchQuery', () => {
      const { store } = setup();

      store.setSearchQuery('alpha');

      expect(store.searchQuery()).toBe('alpha');
    });
  });

  describe('clearSearch', () => {
    it('should reset searchQuery to empty string', () => {
      const { store } = setup();
      store.setSearchQuery('something');

      store.clearSearch();

      expect(store.searchQuery()).toBe('');
    });
  });

  describe('opList computed', () => {
    it('should display all op list when no favorites exist', () => {
      const { store } = setup({ opFavoriteListLength: 0 });

      expect(store.opList().length).toBe(3);
      expect(store.opList().map((op) => op.nom)).toEqual([
        'Organisation Alpha',
        'Organisation Beta',
        'Test Org',
      ]);
    });

    it('should display favorite list when favorites exist', () => {
      const { store } = setup({ opFavoriteListLength: 2 });

      expect(store.opList().length).toBe(2);
      expect(store.opList().map((op) => op.nom)).toEqual([
        'Organisation Alpha',
        'Organisation Beta',
      ]);
    });

    it('should filter by search query', () => {
      const { store } = setup({ opFavoriteListLength: 0 });

      store.setSearchQuery('Alpha');

      expect(store.opList().length).toBe(1);
      expect(store.opList()[0].nom).toBe('Organisation Alpha');
    });

    it('should be case insensitive in search', () => {
      const { store } = setup({ opFavoriteListLength: 0 });

      store.setSearchQuery('alpha');

      expect(store.opList().length).toBe(1);
      expect(store.opList()[0].nom).toBe('Organisation Alpha');
    });

    it('should display no items when search matches nothing', () => {
      const { store } = setup({ opFavoriteListLength: 0 });

      store.setSearchQuery('NonExistent');

      expect(store.opList().length).toBe(0);
    });

    it('should filter favorites by search query', () => {
      const { store } = setup({ opFavoriteListLength: 2 });

      store.setSearchQuery('Alpha');

      expect(store.opList().length).toBe(1);
      expect(store.opList()[0].nom).toBe('Organisation Alpha');
    });
  });
});
