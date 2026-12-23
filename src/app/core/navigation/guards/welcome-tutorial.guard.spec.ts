import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  convertToParamMap,
  Router,
  UrlTree,
} from '@angular/router';
import { WelcomeTutorialMode } from '@domains/welcome-tutorial/welcome-tutorial.models';
import { WelcomeTutorialStore } from '@domains/welcome-tutorial/welcome-tutorial.store';
import {
  welcomeTutorialGuard,
  welcomeTutorialRedirectGuard,
} from './welcome-tutorial.guard';

describe('welcome tutorial guards', () => {
  const mode = signal<WelcomeTutorialMode | null>(null);
  const shouldShow = vi.fn();
  const open = vi.fn();
  const route = {
    paramMap: convertToParamMap({ id: '219400801' }),
    parent: null,
  } as unknown as ActivatedRouteSnapshot;

  function run(guard: CanActivateFn): boolean | UrlTree {
    return TestBed.runInInjectionContext(() => guard(route, null!)) as boolean | UrlTree;
  }

  function urlOf(result: boolean | UrlTree): string {
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  }

  beforeEach(() => {
    mode.set(null);
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: WelcomeTutorialStore, useValue: { mode, shouldShow, open } },
      ],
    });
  });

  describe('welcomeTutorialRedirectGuard', () => {
    it('should let the user reach the home page when there is nothing to show', () => {
      shouldShow.mockReturnValue(false);
      expect(run(welcomeTutorialRedirectGuard)).toBe(true);
      expect(open).not.toHaveBeenCalled();
    });

    it('should open the tutorial instead of the home page for a new user', () => {
      shouldShow.mockReturnValue(true);
      expect(urlOf(run(welcomeTutorialRedirectGuard))).toBe('/app/219400801/bienvenue');
      expect(open).toHaveBeenCalledWith('first-visit');
    });
  });

  describe('welcomeTutorialGuard', () => {
    it.each<WelcomeTutorialMode>(['first-visit', 'home'])(
      'should give access to the tutorial opened in %s mode',
      (openedMode) => {
        mode.set(openedMode);
        expect(run(welcomeTutorialGuard)).toBe(true);
      },
    );

    it('should redirect to the home page when the tutorial was not opened', () => {
      expect(urlOf(run(welcomeTutorialGuard))).toBe('/app/219400801/accueil');
    });
  });
});
