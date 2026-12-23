import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { PERMISSION_MODULE } from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';
import { opPermissionGuard } from './op-permission.guard';

describe('opPermissionGuard', () => {
  let hasPermissionsSpy: Mock;
  let selectedOpId: ReturnType<typeof signal<string | null>>;
  let router: Router;

  beforeEach(() => {
    hasPermissionsSpy = vi.fn().mockReturnValue(false);
    selectedOpId = signal<string | null>(null);

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthenticationStore,
          useValue: { hasPermissions: hasPermissionsSpy },
        },
        {
          provide: OpStore,
          useValue: { selectedOpId },
        },
      ],
    });

    router = TestBed.inject(Router);
  });

  it('should allow access when permission is granted (op-scoped)', () => {
    hasPermissionsSpy.mockReturnValue(true);
    selectedOpId.set('219400801');
    const guard = opPermissionGuard(PERMISSION_MODULE.GESTION_EQUIPE, 'read');

    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, null!),
    );

    expect(result).toBe(true);
    expect(hasPermissionsSpy).toHaveBeenCalledWith(
      PERMISSION_MODULE.GESTION_EQUIPE,
      'read',
      '219400801',
    );
  });

  it('should redirect to /forbidden when permission is denied (op-scoped)', () => {
    hasPermissionsSpy.mockReturnValue(false);
    selectedOpId.set('219400801');
    const guard = opPermissionGuard(PERMISSION_MODULE.GESTION_EQUIPE, 'read');

    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, null!),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/forbidden');
  });

  it('should call hasPermissions with opId=null when no op is selected', () => {
    hasPermissionsSpy.mockReturnValue(true);
    const guard = opPermissionGuard(PERMISSION_MODULE.ADMINISTRATION, 'read');

    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, null!),
    );

    expect(result).toBe(true);
    expect(hasPermissionsSpy).toHaveBeenCalledWith(
      PERMISSION_MODULE.ADMINISTRATION,
      'read',
      null,
    );
  });

  it('should redirect to /forbidden when global permission is denied (no op selected)', () => {
    hasPermissionsSpy.mockReturnValue(false);
    const guard = opPermissionGuard(PERMISSION_MODULE.ADMINISTRATION, 'read');

    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, null!),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/forbidden');
  });
});
