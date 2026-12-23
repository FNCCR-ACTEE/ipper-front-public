import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { OrganismesPublicsFacade } from '@features/organismes-publics/organismes-publics.facade';
import { OrganismesPublicsStore } from '@features/organismes-publics/organismes-publics.store';
import { OrganismesPublicsPage } from './organismes-publics.page';

describe('OrganismesPublicsPage', () => {
  let component: OrganismesPublicsPage;
  let fixture: ComponentFixture<OrganismesPublicsPage>;

  beforeEach(async () => {
    const facadeMock = {
      searchQuery: signal(''),
      opList: signal([]),
      connectedUserEmail: signal('user@test.fr'),
      setSearchQuery: vi.fn(),
      clearSearch: vi.fn(),
      selectOp: vi.fn(),
      logout: vi.fn(),
    };

    const storeMock = {
      searchQuery: signal(''),
      opList: signal([]),
      setSearchQuery: vi.fn(),
      clearSearch: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [OrganismesPublicsPage],
    })
      .overrideComponent(OrganismesPublicsPage, {
        set: {
          providers: [
            { provide: OrganismesPublicsFacade, useValue: facadeMock },
            { provide: OrganismesPublicsStore, useValue: storeMock },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(OrganismesPublicsPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
