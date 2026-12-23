import { signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { WelcomeTutorialStore } from '@domains/welcome-tutorial/welcome-tutorial.store';
import { WelcomeTutorialFacade } from '@features/welcome-tutorial/welcome-tutorial.facade';
import { WelcomeTutorialStepsStore } from '@features/welcome-tutorial/welcome-tutorial-steps.store';
import { WelcomeTutorialComponent } from './welcome-tutorial.component';

describe('WelcomeTutorialComponent', () => {
  const user = signal({ id: 'user-1', preferences: {} });
  const updatePreferences = vi.fn();
  const goTo = vi.fn();
  let tutorialStore: InstanceType<typeof WelcomeTutorialStore>;
  let fixture: ComponentFixture<WelcomeTutorialComponent>;
  let element: HTMLElement;

  function button(label: string): HTMLButtonElement | undefined {
    return [...element.querySelectorAll('button')].find((candidate) =>
      candidate.textContent?.includes(label),
    );
  }

  async function click(label: string): Promise<void> {
    button(label)!.click();
    await fixture.whenStable();
  }

  async function goToStep(stepNumber: number): Promise<void> {
    for (let i = 1; i < stepNumber; i++) await click('Suivant');
  }

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(WelcomeTutorialComponent);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [WelcomeTutorialComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        WelcomeTutorialFacade,
        WelcomeTutorialStepsStore,
        {
          provide: AuthenticationStore,
          useValue: {
            user,
            updatePreferences,
          },
        },
        { provide: NavigationService, useValue: { goTo } },
      ],
    }).compileComponents();
    tutorialStore = TestBed.inject(WelcomeTutorialStore);
  });

  describe('first visit', () => {
    beforeEach(async () => {
      tutorialStore.open('first-visit');
      await render();
    });

    it('should be marked as seen as soon as it is displayed', () => {
      expect(updatePreferences).toHaveBeenCalledExactlyOnceWith({
        tutoBienvenueVu: true,
      });
    });

    it('should focus the title when opened', () => {
      expect(document.activeElement).toBe(element.querySelector('h1'));
    });

    it('should open on the first step with a disabled previous button', () => {
      expect(element.querySelector('[aria-current="step"]')?.textContent).toContain(
        'Consulter et enrichir vos sites',
      );
      expect(element.classList).toContain('sites');
      expect(button('Précédent')!.disabled).toBe(true);
    });

    it('should describe only the active step', async () => {
      await click('Suivant');
      const descriptions = element.querySelectorAll('.step-description');
      expect(descriptions.length).toBe(1);
      expect(descriptions[0].textContent).toContain('Créez vos PDL.');
    });

    it('should match the dot, the illustration and the colour with the step', async () => {
      await click('Suivant');
      const dots = [...element.querySelectorAll('.dot')];
      expect(dots.map((dot) => dot.classList.contains('active'))).toEqual([
        false,
        true,
        false,
        false,
      ]);
      const visible = element.querySelectorAll('img.visible');
      expect(visible.length).toBe(1);
      expect(visible[0].getAttribute('src')).toContain('welcome-tutorial-step-2');
      expect(element.classList).toContain('consommations');
    });

    it('should not offer any interactive element in the list or the pagination', () => {
      expect(element.querySelector('.steps button, .steps a')).toBeNull();
      expect(element.querySelector('.pagination button, .pagination a')).toBeNull();
    });

    it('should focus the title back when returning to the first step', async () => {
      await click('Suivant');
      button('Précédent')!.focus();
      await click('Précédent');
      expect(document.activeElement).toBe(element.querySelector('h1'));
    });

    it('should leave with the access button on the first three steps', async () => {
      for (let step = 1; step <= 3; step++) {
        expect(button('Accéder à IPPER')).toBeDefined();
        await click('Suivant');
      }
      expect(button('Accéder à IPPER')).toBeUndefined();
    });

    it('should go to the home page with the access button', async () => {
      await click('Accéder à IPPER');
      expect(goTo).toHaveBeenCalledWith(IpperRoutes.DASHBOARD);
    });

    it('should go to the home page with the finish button', async () => {
      await goToStep(4);
      expect(button('Suivant')).toBeUndefined();
      await click('Terminer');
      expect(goTo).toHaveBeenCalledWith(IpperRoutes.DASHBOARD);
    });

    it('should go to the home page with the escape key', () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(goTo).toHaveBeenCalledWith(IpperRoutes.DASHBOARD);
    });

    it('should open the FAQ and the support form in a new tab on the last step', async () => {
      await goToStep(4);
      const links = [...element.querySelectorAll<HTMLAnchorElement>('.steps a')];
      expect(links.map(({ href, target }) => ({ href, target }))).toEqual([
        { href: 'https://ipper.zendesk.com/hc/fr', target: '_blank' },
        { href: 'https://ipper.zendesk.com/hc/fr/requests/new', target: '_blank' },
      ]);
    });

    it('should not have a close button', () => {
      expect(button('Fermer')).toBeUndefined();
    });

    it('should close the tutorial when destroyed', () => {
      fixture.destroy();
      expect(tutorialStore.mode()).toBeNull();
    });
  });

  describe('opened from the home page', () => {
    beforeEach(async () => {
      tutorialStore.open('home');
      await render();
    });

    it('should replace the access button with a close button', async () => {
      expect(button('Accéder à IPPER')).toBeUndefined();
      await click('Fermer');
      expect(goTo).toHaveBeenCalledWith(IpperRoutes.DASHBOARD);
    });
  });
});
