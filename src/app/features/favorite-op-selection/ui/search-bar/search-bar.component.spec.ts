import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { FavoriteOpSelectionFacade } from '@features/favorite-op-selection/favorite-op-selection.facade';
import { FavoriteOpSelectionSearchBarComponent } from './search-bar.component';

describe('SearchBarComponent', () => {
  let component: FavoriteOpSelectionSearchBarComponent;
  let fixture: ComponentFixture<FavoriteOpSelectionSearchBarComponent>;

  beforeEach(async () => {
    const facadeMock = {
      searchQuery: signal(''),
      setSearchQuery: vi.fn(),
      resetSearch: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [FavoriteOpSelectionSearchBarComponent],
      providers: [{ provide: FavoriteOpSelectionFacade, useValue: facadeMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(FavoriteOpSelectionSearchBarComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
