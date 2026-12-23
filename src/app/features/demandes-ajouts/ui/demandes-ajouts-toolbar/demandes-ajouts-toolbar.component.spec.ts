import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { DEMANDES_AJOUTS_LIST_FACADE } from '../../demandes-ajouts-list.facade';
import {
  DEMANDE_STATUT_OPTIONS,
  DemandeAjoutOpStatut,
} from '../../demandes-ajouts.model';
import { DemandesAjoutsToolbarComponent } from './demandes-ajouts-toolbar.component';

describe('DemandesAjoutsToolbarComponent', () => {
  let fixture: ComponentFixture<DemandesAjoutsToolbarComponent>;
  const resultsCount = signal(2);
  const sortCount = signal(0);
  const facade = {
    resultsCount,
    sortCount,
    statutFilter: signal<DemandeAjoutOpStatut | null>(null),
    statutOptions: signal(DEMANDE_STATUT_OPTIONS),
    searchLabel: 'Rechercher par numéro SIREN ou nom de collectivité',
    setSearchQuery: vi.fn().mockName('facade.setSearchQuery'),
    setStatutFilter: vi.fn().mockName('facade.setStatutFilter'),
    openSortModal: vi.fn().mockName('facade.openSortModal').mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    resultsCount.set(2);
    sortCount.set(0);

    TestBed.configureTestingModule({
      imports: [DemandesAjoutsToolbarComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: DEMANDES_AJOUTS_LIST_FACADE, useValue: facade },
      ],
    });
    fixture = TestBed.createComponent(DemandesAjoutsToolbarComponent);
    await fixture.whenStable();
  });

  it('should announce the results count in a status region', async () => {
    const status: HTMLElement = fixture.nativeElement.querySelector('[role="status"]');
    expect(status.textContent?.trim()).toBe('2 résultats');

    resultsCount.set(1);
    await fixture.whenStable();

    expect(status.textContent?.trim()).toBe('1 résultat');
  });

  it('should forward the search query to the facade', async () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.value = '243 400 017';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();

    expect(facade.setSearchQuery).toHaveBeenLastCalledWith('243 400 017');
  });

  it('should open the sort modal from the "Trier" button', async () => {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('button[acteeButton]');
    expect(button.textContent?.replace(/\s+/g, ' ').trim()).toBe('Trier');

    button.click();
    await fixture.whenStable();

    expect(facade.openSortModal).toHaveBeenCalled();
  });

  it('should display the number of active sort criteria', async () => {
    sortCount.set(2);
    await fixture.whenStable();

    const badge: HTMLElement = fixture.nativeElement.querySelector(
      'button[acteeButton] actee-badge',
    );
    expect(badge.textContent).toContain('2');
  });
});
