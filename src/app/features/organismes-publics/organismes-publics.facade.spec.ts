import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { LogoutUseCase } from '@domains/authentication/use-cases/logout.usecase';
import { SetPreferredOpUseCase } from '@domains/op/use-cases/setPreferredOp.usecase';

import { OrganismesPublicsFacade } from './organismes-publics.facade';
import { OrganismesPublicsStore } from './organismes-publics.store';

describe('OrganismesPublicsFacade', () => {
  let facade: OrganismesPublicsFacade;
  let storeMock: {
    searchQuery: ReturnType<typeof signal<string>>;
    opList: ReturnType<typeof signal>;
    setSearchQuery: Mock;
    clearSearch: Mock;
  };
  let authStoreMock: {
    connectedUserEmail: ReturnType<typeof signal<string | undefined>>;
  };
  let setPreferredOpUseCaseMock: { execute: Mock };
  let logoutUseCaseMock: { execute: Mock };
  let routerMock: { navigate: Mock };

  beforeEach(() => {
    storeMock = {
      searchQuery: signal(''),
      opList: signal([]),
      setSearchQuery: vi.fn(),
      clearSearch: vi.fn(),
    };

    authStoreMock = {
      connectedUserEmail: signal<string | undefined>('user@test.fr'),
    };

    setPreferredOpUseCaseMock = {
      execute: vi.fn().mockName('SetPreferredOpUseCase.execute'),
    };
    logoutUseCaseMock = {
      execute: vi.fn().mockName('LogoutUseCase.execute'),
    };
    logoutUseCaseMock.execute.mockReturnValue(Promise.resolve());
    routerMock = {
      navigate: vi.fn().mockName('Router.navigate'),
    };

    TestBed.configureTestingModule({
      providers: [
        OrganismesPublicsFacade,
        { provide: OrganismesPublicsStore, useValue: storeMock },
        { provide: AuthenticationStore, useValue: authStoreMock },
        { provide: SetPreferredOpUseCase, useValue: setPreferredOpUseCaseMock },
        { provide: LogoutUseCase, useValue: logoutUseCaseMock },
        { provide: Router, useValue: routerMock },
      ],
    });

    facade = TestBed.inject(OrganismesPublicsFacade);
  });

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  describe('exposed properties', () => {
    it('should expose searchQuery from store', () => {
      expect(facade.searchQuery()).toBe('');
    });

    it('should expose opList from store', () => {
      expect(facade.opList()).toEqual([]);
    });

    it('should expose connectedUserEmail from AuthenticationStore', () => {
      expect(facade.connectedUserEmail()).toBe('user@test.fr');
    });
  });

  describe('setSearchQuery', () => {
    it('should delegate to store', () => {
      facade.setSearchQuery('test');

      expect(storeMock.setSearchQuery).toHaveBeenCalledWith('test');
    });
  });

  describe('clearSearch', () => {
    it('should delegate to store', () => {
      facade.clearSearch();

      expect(storeMock.clearSearch).toHaveBeenCalled();
    });
  });

  describe('selectOp', () => {
    it('should execute SetPreferredOpUseCase with the op id', () => {
      facade.selectOp('op-123');

      expect(setPreferredOpUseCaseMock.execute).toHaveBeenCalledWith('op-123');
    });

    it('should navigate to the default page for the selected op', () => {
      facade.selectOp('op-123');

      expect(routerMock.navigate).toHaveBeenCalledWith(['app', 'op-123', 'accueil']);
    });
  });

  describe('logout', () => {
    it('should call LogoutUseCase.execute', () => {
      facade.logout();

      expect(logoutUseCaseMock.execute).toHaveBeenCalled();
    });
  });
});
