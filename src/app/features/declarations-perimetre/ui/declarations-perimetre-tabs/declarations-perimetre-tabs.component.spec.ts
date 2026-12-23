import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DeclarationsPerimetreFacade } from '../../declarations-perimetre.facade';
import {
  DECLARATIONS_PERIMETRE_TABS,
  DeclarationsPerimetreTab,
} from '../../declarations-perimetre.model';
import { DeclarationsPerimetreTabsComponent } from './declarations-perimetre-tabs.component';

describe('DeclarationsPerimetreTabsComponent', () => {
  let fixture: ComponentFixture<DeclarationsPerimetreTabsComponent>;
  const activeTab = signal<DeclarationsPerimetreTab>(
    DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS,
  );
  const aVerifierCount = signal(3);
  const canWriteAdministration = signal(true);
  const goTo = vi.fn().mockName('DeclarationsPerimetreFacade.goTo');

  const tabs = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('actee-tab'));
  const labels = (): string[] =>
    tabs().map((tab) => tab.textContent?.replace(/\s+/g, ' ').trim() ?? '');

  beforeEach(async () => {
    activeTab.set(DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS);
    aVerifierCount.set(3);
    canWriteAdministration.set(true);
    goTo.mockClear();

    TestBed.configureTestingModule({
      imports: [DeclarationsPerimetreTabsComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: DeclarationsPerimetreFacade,
          useValue: { activeTab, aVerifierCount, canWriteAdministration, goTo },
        },
      ],
    });
    fixture = TestBed.createComponent(DeclarationsPerimetreTabsComponent);
    await fixture.whenStable();
  });

  it('should display both tabs with the "à vérifier" count for a superadmin', () => {
    expect(labels()).toEqual(['Vérifications (3)', 'Import hors plateforme']);
  });

  it('should hide the import tab without the administration write permission', async () => {
    canWriteAdministration.set(false);
    await fixture.whenStable();

    expect(labels()).toEqual(['Vérifications (3)']);
  });

  it('should navigate to the import tab when it becomes active', async () => {
    const importTab = fixture.debugElement.queryAll(By.css('actee-tab'))[1];
    importTab.triggerEventHandler('activeChange', true);
    await fixture.whenStable();

    expect(goTo).toHaveBeenCalledWith(DECLARATIONS_PERIMETRE_TABS.IMPORT);
  });
});
