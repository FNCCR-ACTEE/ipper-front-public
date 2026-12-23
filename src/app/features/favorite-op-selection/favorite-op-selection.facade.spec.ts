import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificationService } from '@shared/components/notification/notification.service';
import { SidebarStore } from '@features/sidebar/sidebar.store';
import { FavoriteOpSelectionFacade } from './favorite-op-selection.facade';
import { FavoriteOpSelectionStore } from './favorite-op-selection.store';

describe('FavoriteOpSelectionFacade', () => {
  let facade: FavoriteOpSelectionFacade;
  let storeSpy: {
    setSearchQuery: Mock;
    addFavorite: Mock;
    removeFavorite: Mock;
    selectAll: Mock;
    resetFavorites: Mock;
    saveFavoriteList: Mock;
    toggleOpFavoriteSelection: Mock;
    searchQuery: Mock;
    opList: Mock;
    userFavorites: Mock;
    userFavoritesLength: Mock;
    parentOp: Mock;
    isAllFavoriteSelected: Mock;
    isFavorite: Mock;
    isOpened: Mock;
    position: Mock;
  };
  let notificationSpy: { success: Mock };

  const setup = (favoriteList: string[] = []) => {
    storeSpy = {
      setSearchQuery: vi.fn().mockName('FavoriteOpSelectionStore.setSearchQuery'),
      addFavorite: vi.fn().mockName('FavoriteOpSelectionStore.addFavorite'),
      removeFavorite: vi.fn().mockName('FavoriteOpSelectionStore.removeFavorite'),
      selectAll: vi.fn().mockName('FavoriteOpSelectionStore.selectAll'),
      resetFavorites: vi.fn().mockName('FavoriteOpSelectionStore.resetFavorites'),
      saveFavoriteList: vi.fn().mockName('FavoriteOpSelectionStore.saveFavoriteList'),
      toggleOpFavoriteSelection: vi
        .fn()
        .mockName('FavoriteOpSelectionStore.toggleOpFavoriteSelection'),
      searchQuery: vi.fn().mockReturnValue(''),
      opList: vi.fn().mockReturnValue([]),
      userFavorites: vi.fn().mockReturnValue(favoriteList),
      userFavoritesLength: vi.fn().mockReturnValue(favoriteList.length),
      parentOp: vi.fn().mockReturnValue(null),
      isAllFavoriteSelected: vi.fn().mockReturnValue(false),
      isFavorite: vi.fn().mockReturnValue(false),
      isOpened: vi.fn().mockReturnValue(false),
      position: vi.fn().mockReturnValue('left'),
    };

    notificationSpy = {
      success: vi.fn().mockName('NotificationService.success'),
    };

    TestBed.configureTestingModule({
      providers: [
        FavoriteOpSelectionFacade,
        { provide: FavoriteOpSelectionStore, useValue: storeSpy },
        { provide: NotificationService, useValue: notificationSpy },
        { provide: SidebarStore, useValue: { minimized: signal(false) } },
      ],
    });

    facade = TestBed.inject(FavoriteOpSelectionFacade);
  };

  describe('public properties', () => {
    it('should expose searchQuery from store', () => {
      setup();

      expect(facade.searchQuery).toBe(storeSpy.searchQuery);
    });

    it('should expose opList from store', () => {
      setup();

      expect(facade.opList).toBe(storeSpy.opList);
    });

    it('should expose favoriteList from store userFavorites', () => {
      setup();

      expect(facade.favoriteList).toBe(storeSpy.userFavorites);
    });

    it('should expose userFavoritesLength from store', () => {
      setup();

      expect(facade.userFavoritesLength).toBe(storeSpy.userFavoritesLength);
    });

    it('should expose parentOp from store', () => {
      setup();

      expect(facade.parentOp).toBe(storeSpy.parentOp);
    });

    it('should expose isAllFavoriteSelected from store', () => {
      setup();

      expect(facade.isAllFavoriteSelected).toBe(storeSpy.isAllFavoriteSelected);
    });

    it('should expose isFavorite from store', () => {
      setup();

      expect(facade.isFavorite).toBe(storeSpy.isFavorite);
    });

    it('should expose isOpened from store', () => {
      setup();

      expect(facade.isOpened).toBe(storeSpy.isOpened);
    });

    it('should expose position from store', () => {
      setup();

      expect(facade.position).toBe(storeSpy.position);
    });

    it('should expose isNavigationMinimized from SidebarStore', () => {
      setup();

      expect(facade.isNavigationMinimized()).toBe(false);
    });
  });

  describe('setSearchQuery', () => {
    it('should delegate to store setSearchQuery', () => {
      setup();

      facade.setSearchQuery('test');

      expect(storeSpy.setSearchQuery).toHaveBeenCalledWith('test');
    });
  });

  describe('resetSearch', () => {
    it('should call store setSearchQuery with empty string', () => {
      setup();

      facade.resetSearch();

      expect(storeSpy.setSearchQuery).toHaveBeenCalledWith('');
    });
  });

  describe('toggleFavoriteOp', () => {
    it('should add favorite when op is not in the list', () => {
      setup([]);

      facade.toggleFavoriteOp('op-1');

      expect(storeSpy.addFavorite).toHaveBeenCalledWith('op-1');
      expect(storeSpy.removeFavorite).not.toHaveBeenCalled();
    });

    it('should remove favorite when op is already in the list', () => {
      setup(['op-1', 'op-2']);

      facade.toggleFavoriteOp('op-1');

      expect(storeSpy.removeFavorite).toHaveBeenCalledWith('op-1');
      expect(storeSpy.addFavorite).not.toHaveBeenCalled();
    });
  });

  describe('selectAll', () => {
    it('should delegate to store selectAll', () => {
      setup();

      facade.selectAll();

      expect(storeSpy.selectAll).toHaveBeenCalled();
    });
  });

  describe('deselectAll', () => {
    it('should delegate to store resetFavorites', () => {
      setup();

      facade.deselectAll();

      expect(storeSpy.resetFavorites).toHaveBeenCalled();
    });
  });

  describe('saveFavorites', () => {
    it('should call store saveFavoriteList', () => {
      setup();

      facade.saveFavorites();

      expect(storeSpy.saveFavoriteList).toHaveBeenCalled();
    });

    it('should toggle the favorite op selection panel', () => {
      setup();

      facade.saveFavorites();

      expect(storeSpy.toggleOpFavoriteSelection).toHaveBeenCalled();
    });

    it('should display a success notification', () => {
      setup();

      facade.saveFavorites();

      expect(notificationSpy.success).toHaveBeenCalledWith({
        description: 'Périmètre configuré avec succès.',
      });
    });
  });

  describe('toggleFavoriteOpSelection', () => {
    it('should delegate to store toggleOpFavoriteSelection without position', () => {
      setup();

      facade.toggleFavoriteOpSelection();

      expect(storeSpy.toggleOpFavoriteSelection).toHaveBeenCalledWith(undefined);
    });

    it('should delegate to store toggleOpFavoriteSelection with left position', () => {
      setup();

      facade.toggleFavoriteOpSelection('left');

      expect(storeSpy.toggleOpFavoriteSelection).toHaveBeenCalledWith('left');
    });

    it('should delegate to store toggleOpFavoriteSelection with right position', () => {
      setup();

      facade.toggleFavoriteOpSelection('right');

      expect(storeSpy.toggleOpFavoriteSelection).toHaveBeenCalledWith('right');
    });
  });
});
