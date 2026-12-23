import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { inputBinding } from '@angular/core';

import { DefinitionParcellesComponent } from './definition-parcelles.component';
import { AdresseResponse } from './definition-parcelle.autocomplete';

describe('DefinitionParcellesComponent', () => {
  let component: DefinitionParcellesComponent;
  let fixture: ComponentFixture<DefinitionParcellesComponent>;

  // Mock data
  const mockAdresseResponse: AdresseResponse = {
    country: 'France',
    city: 'Paris',
    x: 2.3522,
    y: 48.8566,
    zipcode: '75001',
    street: 'Rue de Rivoli',
    classification: 1,
    kind: 'street',
    fulltext: '1 Rue de Rivoli, 75001 Paris',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DefinitionParcellesComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DefinitionParcellesComponent, {
      bindings: [inputBinding('parcelles', () => ['940800000C0051'])],
    });
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should emit addressSet with last selected coordinates when address is found', () => {
      // Arrange
      let emittedCoordinates: [number, number] | undefined;
      const subscription = component.addressSet.subscribe((coords: [number, number]) => {
        emittedCoordinates = coords;
      });

      // Set an address first to populate last coordinates
      component.setAddress(mockAdresseResponse);

      const event = new Event('keydown');

      // Act
      component.onEnterKey(event);

      // Assert
      expect(emittedCoordinates).toEqual([2.3522, 48.8566]);

      // Cleanup
      subscription.unsubscribe();
    });
  });

  describe('initialSearch', () => {
    it('should prefill the search without opening suggestions', async () => {
      // Act
      const prefilledFixture = TestBed.createComponent(DefinitionParcellesComponent, {
        bindings: [
          inputBinding('parcelles', () => []),
          inputBinding('initialSearch', () => '1 Rue de Rivoli 75001 Paris'),
        ],
      });
      await prefilledFixture.whenStable();
      const prefilled = prefilledFixture.componentInstance;

      // Assert
      expect(prefilled.adresseSearch.value).toBe('1 Rue de Rivoli 75001 Paris');
      expect(prefilled.adresseFound()).toBe(true);
    });
  });

  describe('deleteParcelleFromSelection', () => {
    it('should emit parcelleRemoved with the parcelle reference', () => {
      // Arrange
      let removed: string | undefined;
      const subscription = component.parcelleRemoved.subscribe((parcelle: string) => {
        removed = parcelle;
      });

      // Act
      component.deleteParcelleFromSelection('940800000C0051');

      // Assert
      expect(removed).toBe('940800000C0051');

      // Cleanup
      subscription.unsubscribe();
    });
  });

  describe('parcelleItems', () => {
    it('should keep removed initial parcelles at their place, before added ones', async () => {
      // Act
      const reconfigFixture = TestBed.createComponent(DefinitionParcellesComponent, {
        bindings: [
          inputBinding('parcelles', () => ['C', 'D', 'A']),
          inputBinding('initialParcelles', () => ['A', 'B', 'C']),
        ],
      });
      await reconfigFixture.whenStable();
      const items = reconfigFixture.nativeElement.querySelectorAll('.parcelle');

      // Assert
      expect(
        Array.from(items as NodeListOf<HTMLElement>).map((item) => [
          item.querySelector('.ref')?.textContent?.replace('Nouvelle', '').trim(),
          item.classList.contains('removed'),
          item.classList.contains('added'),
        ]),
      ).toEqual([
        ['A', false, false],
        ['B', true, false],
        ['C', false, false],
        ['D', false, true],
      ]);
    });

    it('should not mark parcelles as added without initial parcelles', async () => {
      // Act
      const creationFixture = TestBed.createComponent(DefinitionParcellesComponent, {
        bindings: [inputBinding('parcelles', () => ['A', 'B'])],
      });
      await creationFixture.whenStable();

      // Assert
      expect(
        creationFixture.nativeElement.querySelectorAll('.parcelle.added').length,
      ).toBe(0);
    });
  });

  describe('restoreParcelle', () => {
    it('should emit parcelleRestored with the parcelle reference', () => {
      // Arrange
      let restored: string | undefined;
      const subscription = component.parcelleRestored.subscribe((parcelle: string) => {
        restored = parcelle;
      });

      // Act
      component.restoreParcelle('940800000C0052');

      // Assert
      expect(restored).toBe('940800000C0052');

      // Cleanup
      subscription.unsubscribe();
    });
  });
});
