import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SetPreferredOpUseCase } from './setPreferredOp.usecase';
import { OpStore } from '../op.store';
import { OP, TypeOP } from '../op.models';

describe('SetPreferredOpUseCase', () => {
  let useCase: SetPreferredOpUseCase;
  let opStore: {
    setSelectedOp: Mock;
    opParent: Mock;
    opListEntityMap: Mock;
  };
  let router: {
    navigate: Mock;
  };

  const mockOp: OP = {
    id: 'op-123',
    nom: 'Test OP',
    typeOp: TypeOP.COMMUNE,
    children: [],
  };

  const mockParentOp: OP = {
    id: 'op-parent',
    nom: 'Parent OP',
    typeOp: TypeOP.COMMUNE,
    children: [],
  };

  beforeEach(() => {
    opStore = {
      setSelectedOp: vi.fn(),
      opParent: vi.fn().mockReturnValue(null),
      opListEntityMap: vi.fn().mockReturnValue({
        'op-123': mockOp,
        'op-parent': mockParentOp,
        'op-saved': { ...mockOp, id: 'op-saved' },
      }),
    };

    router = {
      navigate: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        SetPreferredOpUseCase,
        { provide: OpStore, useValue: opStore },
        { provide: Router, useValue: router },
      ],
    });

    useCase = TestBed.inject(SetPreferredOpUseCase);
    vi.spyOn(Storage.prototype, 'setItem');
    vi.spyOn(Storage.prototype, 'getItem');
  });

  // Les spies portent sur Storage.prototype, partagé entre les tests : sans
  // restauration, les appels s'accumulent d'un test à l'autre.
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('when opId is provided and exists in opList', () => {
    it('should set the selected op in the store', () => {
      useCase.execute('op-123');

      expect(opStore.setSelectedOp).toHaveBeenCalledWith('op-123');
    });

    it('should save the opId in localStorage', () => {
      useCase.execute('op-123');

      expect(window.localStorage.setItem).toHaveBeenCalledWith('preferredOp', 'op-123');
    });

    it('should not read from localStorage', () => {
      useCase.execute('op-123');

      expect(window.localStorage.getItem).not.toHaveBeenCalled();
    });
  });

  describe('when opId is provided but does NOT exist in opList', () => {
    it('should not set the invalid opId in the store', () => {
      useCase.execute('invalid-id');

      expect(opStore.setSelectedOp).not.toHaveBeenCalledWith('invalid-id');
    });

    it('should fallback to localStorage', () => {
      (window.localStorage.getItem as Mock).mockReturnValue('op-saved');

      useCase.execute('invalid-id');

      expect(window.localStorage.getItem).toHaveBeenCalledWith('preferredOp');
      expect(opStore.setSelectedOp).toHaveBeenCalledWith('op-saved');
    });

    it('should fallback to opParent when localStorage is also invalid', () => {
      (window.localStorage.getItem as Mock).mockReturnValue('also-invalid');
      opStore.opParent.mockReturnValue(mockParentOp);

      useCase.execute('invalid-id');

      expect(opStore.setSelectedOp).toHaveBeenCalledWith('op-parent');
    });
  });

  describe('when opId is undefined', () => {
    describe('when preferredOp exists in localStorage and is valid', () => {
      beforeEach(() => {
        (window.localStorage.getItem as Mock).mockReturnValue('op-saved');
      });

      it('should set the selected op from localStorage', () => {
        useCase.execute();

        expect(opStore.setSelectedOp).toHaveBeenCalledWith('op-saved');
      });

      it('should not call opParent', () => {
        useCase.execute();

        expect(opStore.opParent).not.toHaveBeenCalled();
      });
    });

    describe('when preferredOp in localStorage is invalid', () => {
      beforeEach(() => {
        (window.localStorage.getItem as Mock).mockReturnValue('stale-id');
      });

      it('should fallback to opParent', () => {
        opStore.opParent.mockReturnValue(mockParentOp);

        useCase.execute();

        expect(opStore.setSelectedOp).toHaveBeenCalledWith('op-parent');
      });
    });

    describe('when preferredOp does not exist in localStorage', () => {
      beforeEach(() => {
        (window.localStorage.getItem as Mock).mockReturnValue(null);
      });

      describe('when opParent exists', () => {
        beforeEach(() => {
          opStore.opParent.mockReturnValue(mockParentOp);
        });

        it('should set the selected op from opParent', () => {
          useCase.execute();

          expect(opStore.setSelectedOp).toHaveBeenCalledWith('op-parent');
        });

        it('should save the opParent id in localStorage', () => {
          useCase.execute();

          expect(window.localStorage.setItem).toHaveBeenCalledWith(
            'preferredOp',
            'op-parent',
          );
        });
      });

      describe('when opParent does not exist', () => {
        beforeEach(() => {
          opStore.opParent.mockReturnValue(null);
        });

        it('should not set any selected op', () => {
          useCase.execute();

          expect(opStore.setSelectedOp).not.toHaveBeenCalled();
        });

        it('should not save anything in localStorage', () => {
          useCase.execute();

          expect(window.localStorage.setItem).not.toHaveBeenCalled();
        });
      });
    });
  });
});
