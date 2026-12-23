import type { Mock } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { signal } from '@angular/core';

import { OP, OpFavorite, TypeOP } from '@domains/op/op.models';
import { OpSelectionListComponent } from './op-selection-list.component';
import { OrganismesPublicsFacade } from '../../organismes-publics.facade';

describe('OpSelectionListComponent', () => {
  let component: OpSelectionListComponent;
  let fixture: ComponentFixture<OpSelectionListComponent>;
  let facadeMock: {
    searchQuery: ReturnType<typeof signal<string>>;
    opList: ReturnType<typeof signal<(OP | OpFavorite)[]>>;
    connectedUserEmail: ReturnType<typeof signal<string | undefined>>;
    setSearchQuery: Mock;
    clearSearch: Mock;
    selectOp: Mock;
    logout: Mock;
  };

  const mockOpList: OP[] = [
    { id: '1', nom: 'Organisation Alpha', typeOp: TypeOP.COMMUNE, children: [] },
    { id: '2', nom: 'Organisation Beta', typeOp: TypeOP.CC, children: [] },
  ];

  beforeEach(async () => {
    facadeMock = {
      searchQuery: signal(''),
      opList: signal<(OP | OpFavorite)[]>(mockOpList),
      connectedUserEmail: signal<string | undefined>('user@test.fr'),
      setSearchQuery: vi.fn(),
      clearSearch: vi.fn(),
      selectOp: vi.fn(),
      logout: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [OpSelectionListComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: OrganismesPublicsFacade, useValue: facadeMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OpSelectionListComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Template rendering', () => {
    it('should display the connected user email', () => {
      const emailEl = fixture.nativeElement.querySelector('.connected-user');

      expect(emailEl.textContent.trim()).toBe('user@test.fr');
    });

    it('should display op list as buttons', async () => {
      const buttons = fixture.nativeElement.querySelectorAll('.button-list');

      expect(buttons.length).toBe(2);
      expect(buttons[0].textContent.trim()).toBe('Organisation Alpha');
      expect(buttons[1].textContent.trim()).toBe('Organisation Beta');
    });

    it('should display no-result message when op list is empty', async () => {
      facadeMock.opList.set([]);
      fixture.detectChanges();
      await fixture.whenStable();

      const noResult = fixture.nativeElement.querySelector('.no-result');

      expect(noResult).toBeTruthy();
      expect(noResult.textContent.trim()).toBe(
        'Aucun organisme ne correspond à votre recherche',
      );
    });

    it('should call selectOp when an op button is clicked', () => {
      const firstButton = fixture.nativeElement.querySelector('.button-list');
      firstButton.click();

      expect(facadeMock.selectOp).toHaveBeenCalledWith('1');
    });

    it('should call logout when disconnect link is clicked', () => {
      const logoutLink = fixture.nativeElement.querySelector('actee-button-link');
      logoutLink.click();

      expect(facadeMock.logout).toHaveBeenCalled();
    });
  });
});
