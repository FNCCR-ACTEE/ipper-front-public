import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { mcpLoginErrorGuard } from './mcp-login-error.guard';

describe('mcpLoginErrorGuard', () => {
  const buildRoute = (queryParams: Record<string, string>): ActivatedRouteSnapshot =>
    ({ queryParamMap: convertToParamMap(queryParams) }) as ActivatedRouteSnapshot;

  const state = {} as RouterStateSnapshot;

  const runGuard = (queryParams: Record<string, string>) =>
    TestBed.runInInjectionContext(() =>
      mcpLoginErrorGuard(buildRoute(queryParams), state),
    );

  it('should show the message of a known code and redirect to /login without the param', () => {
    // GIVEN the backend sent the browser to the login page with a known code
    // WHEN the login route is activated
    const result = runGuard({ mcp: 'compte-inconnu' });

    // THEN the login error is shown and the url is rewritten without the param
    expect(TestBed.inject(AuthenticationStore).errorMessage()).toContain(
      'Aucun compte IPPER',
    );
    expect(result).toBeInstanceOf(UrlTree);
    expect((result as UrlTree).toString()).toBe('/login');
  });

  it('should tell an inactive account to wait for its activation', () => {
    // GIVEN the code of an account not yet activated
    // WHEN the login route is activated
    runGuard({ mcp: 'compte-inactif' });

    // THEN the message names the activation
    expect(TestBed.inject(AuthenticationStore).errorMessage()).toContain(
      'pas encore activé',
    );
  });

  it('should let a plain visit of the login page through', () => {
    // GIVEN no param
    // WHEN the login route is activated
    const result = runGuard({});

    // THEN no error is shown and the navigation goes on
    expect(result).toBe(true);
    expect(TestBed.inject(AuthenticationStore).errorMessage()).toBeNull();
  });

  it('should ignore an unknown code', () => {
    // GIVEN a code the front does not know
    // WHEN the login route is activated
    const result = runGuard({ mcp: 'autre-chose' });

    // THEN nothing happens
    expect(result).toBe(true);
    expect(TestBed.inject(AuthenticationStore).errorMessage()).toBeNull();
  });
});
