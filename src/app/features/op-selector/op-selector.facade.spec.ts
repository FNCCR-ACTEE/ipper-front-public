import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { SetPreferredOpUseCase } from '@domains/op/use-cases/setPreferredOp.usecase';
import { FavoriteOpSelectionFacade } from '@features/favorite-op-selection/favorite-op-selection.facade';
import { SidebarStore } from '@features/sidebar/sidebar.store';

import { OpSelectorFacade } from './op-selector.facade';
import { OpSelectorStore } from './op-selector.store';

describe('OpSelectorFacade', () => {
  let facade: OpSelectorFacade;
  let opSelectorStoreMock: {
    isOpened: ReturnType<typeof signal<boolean>>;
    searchQuery: ReturnType<typeof signal<string>>;
    opList: ReturnType<typeof signal>;
    selectedOp: ReturnType<typeof signal>;
    selectedOpId: ReturnType<typeof signal>;
    opFavoriteListLength: ReturnType<typeof signal<number>>;
    open: Mock;
    close: Mock;
    setSearchQuery: Mock;
    clearSearch: Mock;
  };
  let sidebarStoreMock: {
    minimized: ReturnType<typeof signal<boolean>>;
  };
  let favoriteOpSelectionFacadeMock: { toggleFavoriteOpSelection: Mock };
  let setPreferredOpUseCaseMock: { execute: Mock };
  let navigationMock: { goTo: Mock };

  beforeEach(() => {
    opSelectorStoreMock = {
      isOpened: signal(false),
      searchQuery: signal(''),
      opList: signal([]),
      selectedOp: signal(null),
      selectedOpId: signal(null),
      opFavoriteListLength: signal(0),
      open: vi.fn(),
      close: vi.fn(),
      setSearchQuery: vi.fn(),
      clearSearch: vi.fn(),
    };

    sidebarStoreMock = {
      minimized: signal(false),
    };

    favoriteOpSelectionFacadeMock = {
      toggleFavoriteOpSelection: vi
        .fn()
        .mockName('FavoriteOpSelectionFacade.toggleFavoriteOpSelection'),
    };

    setPreferredOpUseCaseMock = {
      execute: vi.fn().mockName('SetPreferredOpUseCase.execute'),
    };

    navigationMock = {
      goTo: vi.fn().mockName('NavigationService.goTo'),
    };

    TestBed.configureTestingModule({
      providers: [
        OpSelectorFacade,
        { provide: OpSelectorStore, useValue: opSelectorStoreMock },
        { provide: SidebarStore, useValue: sidebarStoreMock },
        {
          provide: FavoriteOpSelectionFacade,
          useValue: favoriteOpSelectionFacadeMock,
        },
        { provide: SetPreferredOpUseCase, useValue: setPreferredOpUseCaseMock },
        { provide: NavigationService, useValue: navigationMock },
      ],
    });

    facade = TestBed.inject(OpSelectorFacade);
  });

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  describe('exposed properties', () => {
    it('should expose isOpened from OpSelectorStore', () => {
      expect(facade.isOpened()).toBe(false);
    });

    it('should expose searchQuery from OpSelectorStore', () => {
      expect(facade.searchQuery()).toBe('');
    });

    it('should expose opList from OpSelectorStore', () => {
      expect(facade.opList()).toEqual([]);
    });

    it('should expose selectedOp from OpSelectorStore', () => {
      expect(facade.selectedOp()).toBeNull();
    });

    it('should expose selectedOpId from OpSelectorStore', () => {
      expect(facade.selectedOpId()).toBeNull();
    });

    it('should expose opFavoriteListLength from OpSelectorStore', () => {
      expect(facade.opFavoriteListLength()).toBe(0);
    });

    it('should expose isNavigationMinimized from SidebarStore', () => {
      expect(facade.isNavigationMinimized()).toBe(false);
    });
  });

  describe('setSearchQuery', () => {
    it('should delegate to OpSelectorStore', () => {
      facade.setSearchQuery('test');

      expect(opSelectorStoreMock.setSearchQuery).toHaveBeenCalledWith('test');
    });
  });

  describe('clearSearch', () => {
    it('should delegate to OpSelectorStore', () => {
      facade.clearSearch();

      expect(opSelectorStoreMock.clearSearch).toHaveBeenCalled();
    });
  });

  describe('close', () => {
    it('should delegate to OpSelectorStore', () => {
      facade.close();

      expect(opSelectorStoreMock.close).toHaveBeenCalled();
    });
  });

  describe('openFavoriteSelection', () => {
    it('should call toggleFavoriteOpSelection with left position', () => {
      facade.openFavoriteSelection();

      expect(
        favoriteOpSelectionFacadeMock.toggleFavoriteOpSelection,
      ).toHaveBeenCalledWith('left');
    });
  });

  describe('selectOp', () => {
    it('should execute SetPreferredOpUseCase with the op id', () => {
      facade.selectOp('op-123');

      expect(setPreferredOpUseCaseMock.execute).toHaveBeenCalledWith('op-123');
    });

    it('should close the op selector', () => {
      facade.selectOp('op-123');

      expect(opSelectorStoreMock.close).toHaveBeenCalled();
    });

    it('should navigate to dashboard', () => {
      facade.selectOp('op-123');

      expect(navigationMock.goTo).toHaveBeenCalledWith(IpperRoutes.DASHBOARD);
    });
  });
});
