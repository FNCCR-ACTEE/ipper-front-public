import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideLocationMocks } from '@angular/common/testing';

import { CookiePolicyPage } from './cookie-policy.page';

describe('CookiePolicyPage', () => {
  let component: CookiePolicyPage;
  let fixture: ComponentFixture<CookiePolicyPage>;
  let router: Router;

  function queryAllButtons(): HTMLElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('button, [role="button"]'));
  }

  function findButtonByText(text: string): HTMLElement | undefined {
    return queryAllButtons().find((btn) => btn.textContent?.includes(text));
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CookiePolicyPage],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        provideRouter([]),
        provideLocationMocks(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CookiePolicyPage);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the Eulerian opt-out button', () => {
    const button = findButtonByText("Désactiver la mesure d'audience Eulerian");
    expect(button).toBeTruthy();
  });

  it('should display the cookie manager button', () => {
    const button = findButtonByText('Gestion des cookies');
    expect(button).toBeTruthy();
  });

  it('should display the back to home button', () => {
    const button = findButtonByText("Retour à l'accueil");
    expect(button).toBeTruthy();
  });

  it('should navigate to home when back button is clicked', async () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl');

    const button = findButtonByText("Retour à l'accueil");
    button?.click();

    await fixture.whenStable();

    expect(navigateSpy).toHaveBeenCalled();
  });
});
