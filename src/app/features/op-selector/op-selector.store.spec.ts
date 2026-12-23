import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { OpStore } from '@domains/op/op.store';
import { OP, OpFavorite, TypeOP } from '@domains/op/op.models';
import { OpSelectorStore } from './op-selector.store';

describe('OpSelectorStore', () => {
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
      selectedOpId?: string | null;
      opFavoriteListLength?: number;
      opList?: OP[];
      favorites?: OpFavorite[];
    } = {},
  ) => ({
    selectedOpData: signal(null),
    selectedOpId: signal(overrides.selectedOpId ?? null),
    opFavoriteListLength: signal(overrides.opFavoriteListLength ?? 0),
    opListOrderedByName: signal(overrides.opList ?? mockOpList),
    opFavoriteListOrderedByName: signal(overrides.favorites ?? mockFavorites),
  });

  const setup = (opStoreOverrides: Parameters<typeof createOpStoreMock>[0] = {}) => {
    const opStoreMock = createOpStoreMock(opStoreOverrides);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OpStore, useValue: opStoreMock },
      ],
    });

    const store = TestBed.inject(OpSelectorStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, opStoreMock, httpTesting };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('initial state', () => {
    it('should have isOpened as false', () => {
      const { store } = setup();

      expect(store.isOpened()).toBe(false);
    });

    it('should have searchQuery as empty string', () => {
      const { store } = setup();

      expect(store.searchQuery()).toBe('');
    });
  });

  describe('open', () => {
    it('should set isOpened to true', () => {
      const { store } = setup();

      store.open();

      expect(store.isOpened()).toBe(true);
    });
  });

  describe('close', () => {
    it('should set isOpened to false', () => {
      const { store } = setup();
      store.open();

      store.close();

      expect(store.isOpened()).toBe(false);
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

    it('should place selected op first in the list', () => {
      const { store } = setup({ opFavoriteListLength: 0, selectedOpId: '3' });

      expect(store.opList().map((op) => op.nom)).toEqual([
        'Test Org',
        'Organisation Alpha',
        'Organisation Beta',
      ]);
    });

    it('should place selected op first in favorites list', () => {
      const { store } = setup({ opFavoriteListLength: 2, selectedOpId: '2' });

      expect(store.opList().map((op) => op.nom)).toEqual([
        'Organisation Beta',
        'Organisation Alpha',
      ]);
    });

    it('should not change order when selected op is not in filtered list', () => {
      const { store } = setup({ opFavoriteListLength: 0, selectedOpId: '3' });

      store.setSearchQuery('Organisation');

      expect(store.opList().map((op) => op.nom)).toEqual([
        'Organisation Alpha',
        'Organisation Beta',
      ]);
    });

    it('should not change order when selectedOpId is null', () => {
      const { store } = setup({ opFavoriteListLength: 0, selectedOpId: null });

      expect(store.opList().map((op) => op.nom)).toEqual([
        'Organisation Alpha',
        'Organisation Beta',
        'Test Org',
      ]);
    });
  });

  describe('selectedOp', () => {
    it('should expose selectedOp from OpStore', () => {
      const { store } = setup();

      expect(store.selectedOp()).toBeNull();
    });
  });

  describe('selectedOpId', () => {
    it('should expose selectedOpId from OpStore', () => {
      const { store } = setup({ selectedOpId: '1' });

      expect(store.selectedOpId()).toBe('1');
    });
  });

  describe('opFavoriteListLength', () => {
    it('should expose opFavoriteListLength from OpStore', () => {
      const { store } = setup({ opFavoriteListLength: 2 });

      expect(store.opFavoriteListLength()).toBe(2);
    });
  });
});
