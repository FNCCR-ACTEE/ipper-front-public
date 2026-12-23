import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { MON_ESPACE_TABS } from '@features/mon-espace/mon-espace.model';
import { SidebarFacade } from '@features/sidebar/sidebar.facade';
import { AccountMenuComponent } from './account-menu.component';

describe('AccountMenuComponent', () => {
  let fixture: ComponentFixture<AccountMenuComponent>;
  const userRoleLabel = signal<string | null>('Administrateur');
  const canAccessAdmin = signal(false);
  const facade = {
    user: signal({ prenom: 'Ada', nom: 'Lovelace' }),
    userInitials: signal('AL'),
    userRoleLabel,
    canAccessAdmin,
    openMonEspace: vi.fn().mockName('SidebarFacade.openMonEspace'),
    openAdmin: vi.fn().mockName('SidebarFacade.openAdmin'),
    logout: vi.fn().mockName('SidebarFacade.logout'),
  };

  const text = (selector: string): string =>
    fixture.nativeElement.querySelector(selector)?.textContent?.trim() ?? '';
  const items = (): HTMLButtonElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('actee-dropover-item button'));
  const itemLabels = (): string[] =>
    items().map((item) => item.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  const clickItem = async (label: string): Promise<void> => {
    items()[itemLabels().indexOf(label)].click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    userRoleLabel.set('Administrateur');
    canAccessAdmin.set(false);
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      imports: [AccountMenuComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: SidebarFacade, useValue: facade },
      ],
    });
    fixture = TestBed.createComponent(AccountMenuComponent);
    await fixture.whenStable();
  });

  it('should display the user name, initials and role', () => {
    expect(text('.account-menu__avatar')).toBe('AL');
    expect(text('.account-menu__name')).toBe('Ada Lovelace');
    expect(text('.account-menu__role')).toBe('Administrateur');
  });

  it('should hide the role when it is unknown', async () => {
    userRoleLabel.set(null);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.account-menu__role')).toBeNull();
  });

  it('should list the three account entries', () => {
    expect(itemLabels()).toEqual(['Mon profil', 'Mon organisme', 'Se déconnecter']);
  });

  it('should add the administration entry when the user can access it', async () => {
    canAccessAdmin.set(true);
    await fixture.whenStable();

    expect(itemLabels()).toEqual([
      'Mon profil',
      'Mon organisme',
      'Administration',
      'Se déconnecter',
    ]);
  });

  it('should open Mon espace on the profil tab', async () => {
    await clickItem('Mon profil');

    expect(facade.openMonEspace).toHaveBeenCalledWith(MON_ESPACE_TABS.PROFIL);
  });

  it('should open Mon espace on the organisme tab', async () => {
    await clickItem('Mon organisme');

    expect(facade.openMonEspace).toHaveBeenCalledWith(MON_ESPACE_TABS.ORGANISME);
  });

  it('should open the administration', async () => {
    canAccessAdmin.set(true);
    await fixture.whenStable();

    await clickItem('Administration');

    expect(facade.openAdmin).toHaveBeenCalled();
  });

  it('should log out', async () => {
    await clickItem('Se déconnecter');

    expect(facade.logout).toHaveBeenCalled();
  });
});
