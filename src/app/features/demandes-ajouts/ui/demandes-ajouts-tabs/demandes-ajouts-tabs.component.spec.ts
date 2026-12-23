import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DemandesAjoutsFacade } from '../../demandes-ajouts.facade';
import { DEMANDES_AJOUTS_TABS, DemandesAjoutsTab } from '../../demandes-ajouts.model';
import { DemandesAjoutsTabsComponent } from './demandes-ajouts-tabs.component';

describe('DemandesAjoutsTabsComponent', () => {
  let fixture: ComponentFixture<DemandesAjoutsTabsComponent>;
  const activeTab = signal<DemandesAjoutsTab>(DEMANDES_AJOUTS_TABS.PRIVES);
  const pendingCountByType = signal<Record<'private' | 'public', number | null>>({
    private: 3,
    public: 5,
  });
  const goTo = vi.fn().mockName('DemandesAjoutsFacade.goTo');

  const tabs = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('actee-tab'));

  beforeEach(async () => {
    activeTab.set(DEMANDES_AJOUTS_TABS.PRIVES);
    pendingCountByType.set({ private: 3, public: 5 });

    TestBed.configureTestingModule({
      imports: [DemandesAjoutsTabsComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: DemandesAjoutsFacade,
          useValue: { activeTab, pendingCountByType, goTo },
        },
      ],
    });
    fixture = TestBed.createComponent(DemandesAjoutsTabsComponent);
    await fixture.whenStable();
  });

  it('should display both tabs with their pending count', () => {
    const labels = tabs().map((tab) => tab.textContent?.replace(/\s+/g, ' ').trim());

    expect(labels).toEqual([
      'Accès comptes privés (3)',
      'Organismes publics inconnus (5)',
    ]);
  });

  it('should hide a counter that is not known yet', async () => {
    pendingCountByType.set({ private: 3, public: null });
    await fixture.whenStable();

    expect(tabs()[1].textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Organismes publics inconnus',
    );
  });

  it('should navigate to the public tab when it becomes active', async () => {
    const publicTab = fixture.debugElement.queryAll(By.css('actee-tab'))[1];
    publicTab.triggerEventHandler('activeChange', true);
    await fixture.whenStable();

    expect(goTo).toHaveBeenCalledWith(DEMANDES_AJOUTS_TABS.PUBLICS);
  });
});
