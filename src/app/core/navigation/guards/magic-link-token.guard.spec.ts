import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { magicLinkTokenGuard } from './magic-link-token.guard';

describe('magicLinkTokenGuard', () => {
  const buildRoute = (queryParams: Record<string, string>): ActivatedRouteSnapshot =>
    ({ queryParamMap: convertToParamMap(queryParams) }) as ActivatedRouteSnapshot;

  const state = {} as RouterStateSnapshot;

  it('should allow activation when a token query param is present', () => {
    const result = TestBed.runInInjectionContext(() =>
      magicLinkTokenGuard(buildRoute({ token: 'abc' }), state),
    );

    expect(result).toBe(true);
  });

  it('should redirect to /login when the token is missing', () => {
    const result = TestBed.runInInjectionContext(() =>
      magicLinkTokenGuard(buildRoute({}), state),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect((result as UrlTree).toString()).toBe('/login');
  });
});
