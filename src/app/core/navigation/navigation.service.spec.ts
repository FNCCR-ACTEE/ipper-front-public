import type { Mock } from 'vitest';
import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { NavigationEnd, Router, UrlTree } from '@angular/router';
import { signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';

import { NavigationService } from './navigation.service';
import { OpStore } from '../../domains/op/op.store';
import { defaultPage } from './default-page';

describe('NavigationService', () => {
  let service: NavigationService;
  let routerSpy: {
    navigate: Mock;
    navigateByUrl: Mock;
    serializeUrl: Mock;
    createUrlTree: Mock;
    url: string;
    events: Observable<NavigationEnd>;
  };
  let locationSpy: { back: Mock };
  let opStoreMock: {
    selectedOpId: ReturnType<typeof signal<string | null>>;
  };
  let routerEventsSubject: Subject<NavigationEnd>;

  beforeEach(() => {
    routerEventsSubject = new Subject<NavigationEnd>();
    routerSpy = {
      navigate: vi.fn().mockName('Router.navigate'),
      navigateByUrl: vi.fn().mockName('Router.navigateByUrl'),
      serializeUrl: vi
        .fn((tree: UrlTree) => tree.toString())
        .mockName('Router.serializeUrl'),
      createUrlTree: vi
        .fn()
        .mockName('Router.createUrlTree')
        .mockReturnValue({} as never),
      url: '/app/123/accueil',
      events: routerEventsSubject.asObservable(),
    };
    locationSpy = {
      back: vi.fn().mockName('Location.back'),
    };
    opStoreMock = { selectedOpId: signal<string | null>('123') };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerSpy },
        { provide: Location, useValue: locationSpy },
        { provide: OpStore, useValue: opStoreMock },
      ],
    });
    service = TestBed.inject(NavigationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('goToPreviousPage', () => {
    it('should navigate back when Angular history exists and previous URL does not contain creation', () => {
      routerEventsSubject.next(
        new NavigationEnd(1, '/app/123/accueil', '/app/123/accueil'),
      );
      routerEventsSubject.next(new NavigationEnd(2, '/app/123/sites', '/app/123/sites'));
      vi.spyOn(window.history, 'state', 'get').mockReturnValue({ navigationId: 2 });

      service.goToPreviousMainPage();

      expect(locationSpy.back).toHaveBeenCalled();
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('should navigate to home when Angular history exists but previous URL contains creation', () => {
      routerEventsSubject.next(
        new NavigationEnd(1, '/app/123/creation-site', '/app/123/creation-site'),
      );
      routerEventsSubject.next(new NavigationEnd(2, '/app/123/sites', '/app/123/sites'));
      vi.spyOn(window.history, 'state', 'get').mockReturnValue({ navigationId: 2 });

      service.goToPreviousMainPage();

      expect(locationSpy.back).not.toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['app', '123', defaultPage]);
    });

    it('should navigate to home when no Angular history exists', () => {
      vi.spyOn(window.history, 'state', 'get').mockReturnValue({ navigationId: 1 });

      service.goToPreviousMainPage();

      expect(locationSpy.back).not.toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['app', '123', defaultPage]);
    });

    it('should navigate to home when history state is null', () => {
      vi.spyOn(window.history, 'state', 'get').mockReturnValue(null);

      service.goToPreviousMainPage();

      expect(locationSpy.back).not.toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['app', '123', defaultPage]);
    });

    it('should navigate to home when navigationId is undefined', () => {
      vi.spyOn(window.history, 'state', 'get').mockReturnValue({});

      service.goToPreviousMainPage();

      expect(locationSpy.back).not.toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['app', '123', defaultPage]);
    });
  });

  describe('navigateBackTo', () => {
    const consentements = '/app/123/consentements';
    const target = { toString: () => consentements } as UrlTree;

    it('should go back in history when the target is the previous page', () => {
      routerEventsSubject.next(new NavigationEnd(1, consentements, consentements));
      routerEventsSubject.next(
        new NavigationEnd(
          2,
          `${consentements}/points-de-livraison`,
          `${consentements}/points-de-livraison`,
        ),
      );

      service.navigateBackTo(target);

      expect(locationSpy.back).toHaveBeenCalled();
      expect(routerSpy.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should navigate to the target when it is not the previous page', () => {
      routerEventsSubject.next(
        new NavigationEnd(
          1,
          `${consentements}/points-de-livraison`,
          `${consentements}/points-de-livraison`,
        ),
      );

      service.navigateBackTo(target);

      expect(locationSpy.back).not.toHaveBeenCalled();
      expect(routerSpy.navigateByUrl).toHaveBeenCalledWith(target);
    });
  });

  describe('navigateAfterLogin', () => {
    it('should navigate to redirectUrl when user is active and not pending', () => {
      sessionStorage.setItem('redirectUrl', '/app/123/sites');
      const user = { isActive: true, isPending: false } as Parameters<
        typeof service.navigateAfterLogin
      >[0];

      service.navigateAfterLogin(user);

      expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/app/123/sites');
      expect(sessionStorage.getItem('redirectUrl')).toBeNull();
    });

    it('should navigate to /app when no redirectUrl is stored', () => {
      sessionStorage.removeItem('redirectUrl');
      const user = { isActive: true, isPending: false } as Parameters<
        typeof service.navigateAfterLogin
      >[0];

      service.navigateAfterLogin(user);

      expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/app');
    });

    it('should navigate to premiere-connexion when user is pending', () => {
      const user = { isActive: true, isPending: true } as Parameters<
        typeof service.navigateAfterLogin
      >[0];

      service.navigateAfterLogin(user);

      expect(routerSpy.navigate).toHaveBeenCalledWith(['premiere-connexion']);
    });

    it('should navigate to premiere-connexion when user is not active', () => {
      const user = { isActive: false, isPending: false } as Parameters<
        typeof service.navigateAfterLogin
      >[0];

      service.navigateAfterLogin(user);

      expect(routerSpy.navigate).toHaveBeenCalledWith(['premiere-connexion']);
    });
  });

  describe('openInNewTab', () => {
    it('should open the serialized route in a new tab', () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
      routerSpy.serializeUrl.mockReturnValueOnce('/app/123/pdl/pdl-1/identite');

      service.openInNewTab(['pdl', 'pdl-1', 'identite']);

      expect(routerSpy.createUrlTree).toHaveBeenCalledWith([
        'app',
        '123',
        'pdl',
        'pdl-1',
        'identite',
      ]);
      expect(openSpy).toHaveBeenCalledWith('/app/123/pdl/pdl-1/identite', '_blank');
    });
  });
});
