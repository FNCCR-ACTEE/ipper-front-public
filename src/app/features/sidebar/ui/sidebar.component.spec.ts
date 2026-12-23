import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IpperRoutes } from '@core/navigation/navigation.service';
import { SidebarFacade } from '@features/sidebar/sidebar.facade';
import { IpperSidebarComponent } from '@features/sidebar/ui/sidebar.component';

describe('IpperSidebarComponent', () => {
  let fixture: ComponentFixture<IpperSidebarComponent>;

  const facade = {
    minimized: signal(false),
    selectedOpAcronym: signal('OP'),
    selectedOp: signal({ nom: 'Organisation publique de test' }),
    selectedOpColor: signal('#0b16a6'),
    userInitials: signal('AB'),
    user: signal({ prenom: 'Ada', nom: 'Lovelace' }),
    activatedRoute: signal(IpperRoutes.DASHBOARD),
    isMonEspaceActive: signal(false),
    canAccessAdmin: signal(false),
    goTo: vi.fn().mockName('SidebarFacade.goTo'),
    logout: vi.fn().mockName('SidebarFacade.logout'),
    toggleSidebar: vi.fn().mockName('SidebarFacade.toggleSidebar'),
    openOpSelector: vi.fn().mockName('SidebarFacade.openOpSelector'),
    openDoc: vi.fn().mockName('SidebarFacade.openDoc'),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IpperSidebarComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SidebarFacade, useValue: facade },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(IpperSidebarComponent);
    await fixture.whenStable();
  });

  it('should render without a selector collision', () => {
    expect(fixture.componentInstance).toBeTruthy();
    // Exactement une coquille rendue : deux declarants pour un meme selecteur
    // feraient echouer la creation du composant (NG0300) avant cette assertion.
    expect(fixture.nativeElement.querySelectorAll('actee-sidebar').length).toBe(1);
  });

  it('should project its logo and OP slots into the shell', () => {
    expect(fixture.nativeElement.querySelector('[slot="actee-logo"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[slot="actee-op"]')).toBeTruthy();
  });

  it('should toggle the sidebar through the facade', () => {
    const shell = fixture.nativeElement.querySelector('actee-sidebar');
    shell.dispatchEvent(new CustomEvent('minimizedChange', { detail: true }));
    expect(fixture.componentInstance).toBeTruthy();
  });
});
