import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MonEspaceFacade } from '../../mon-espace.facade';
import { MON_ESPACE_TABS, MonEspaceTab } from '../../mon-espace.model';
import { MonEspaceTabsComponent } from './mon-espace-tabs.component';

describe('MonEspaceTabsComponent', () => {
  let fixture: ComponentFixture<MonEspaceTabsComponent>;
  const activeTab = signal<MonEspaceTab>(MON_ESPACE_TABS.PROFIL);
  const goTo = vi.fn().mockName('MonEspaceFacade.goTo');

  const tabLinks = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('actee-tab a'));
  const labels = (): string[] =>
    tabLinks().map((tab) => tab.textContent?.replace(/\s+/g, ' ').trim() ?? '');

  beforeEach(async () => {
    activeTab.set(MON_ESPACE_TABS.PROFIL);
    goTo.mockClear();

    TestBed.configureTestingModule({
      imports: [MonEspaceTabsComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: MonEspaceFacade, useValue: { activeTab, goTo } },
      ],
    });
    fixture = TestBed.createComponent(MonEspaceTabsComponent);
    await fixture.whenStable();
  });

  it('should display the profil and organisme tabs', () => {
    expect(labels()).toEqual(['Mon profil', 'Mon organisme']);
  });

  it('should mark the active tab', async () => {
    expect(tabLinks()[0].classList).toContain('active');

    activeTab.set(MON_ESPACE_TABS.ORGANISME);
    await fixture.whenStable();

    expect(tabLinks()[1].classList).toContain('active');
    expect(tabLinks()[0].classList).not.toContain('active');
  });

  it('should navigate to the organisme tab when it becomes active', async () => {
    const organismeTab = fixture.debugElement.queryAll(By.css('actee-tab'))[1];
    organismeTab.triggerEventHandler('activeChange', true);
    await fixture.whenStable();

    expect(goTo).toHaveBeenCalledWith(MON_ESPACE_TABS.ORGANISME);
  });
});
