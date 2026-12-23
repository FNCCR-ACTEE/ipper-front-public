import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { computed, signal, WritableSignal } from '@angular/core';
import { firstValueFrom, isObservable, Observable } from 'rxjs';
import { OpStore } from '@domains/op/op.store';
import { OP, TypeOP } from '@domains/op/op.models';
import { SetPreferredOpUseCase } from '@domains/op/use-cases/setPreferredOp.usecase';
import { singleOpRedirectGuard } from './single-op-redirect.guard';

type Status = 'idle' | 'loading' | 'resolved' | 'error';

describe('singleOpRedirectGuard', () => {
  let opListSignal: WritableSignal<OP[]>;
  let statusSignal: WritableSignal<Status>;
  let setPreferredOpSpy: Mock;

  const buildOp = (id: string): OP => ({
    id,
    typeOp: TypeOP.COMMUNE,
    nom: `OP ${id}`,
    children: [],
  });

  beforeEach(() => {
    opListSignal = signal<OP[]>([]);
    statusSignal = signal<Status>('resolved');
    setPreferredOpSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        {
          provide: OpStore,
          useValue: {
            opListStatus: statusSignal,
            singleOp: computed(() => {
              const opList = opListSignal();
              return opList.length === 1 ? opList[0] : null;
            }),
          },
        },
        {
          provide: SetPreferredOpUseCase,
          useValue: { execute: setPreferredOpSpy },
        },
      ],
    });
  });

  function runGuard(): ReturnType<typeof singleOpRedirectGuard> {
    return TestBed.runInInjectionContext(() =>
      singleOpRedirectGuard(
        {} as ActivatedRouteSnapshot,
        { url: '/organismes-publics' } as RouterStateSnapshot,
      ),
    );
  }

  it('should redirect to the home page of the single OP', () => {
    opListSignal.set([buildOp('op-1')]);

    const result = runGuard();

    expect(result).toBeInstanceOf(UrlTree);
    expect((result as UrlTree).toString()).toBe('/app/op-1/accueil');
    expect(setPreferredOpSpy).toHaveBeenCalledWith('op-1');
  });

  it('should allow access when the user has several OPs', () => {
    opListSignal.set([buildOp('op-1'), buildOp('op-2')]);

    const result = runGuard();

    expect(result).toBe(true);
    expect(setPreferredOpSpy).not.toHaveBeenCalled();
  });

  it('should allow access when the user has no OP', () => {
    const result = runGuard();

    expect(result).toBe(true);
    expect(setPreferredOpSpy).not.toHaveBeenCalled();
  });

  it('should wait for the OP list to be resolved before redirecting', async () => {
    statusSignal.set('loading');

    const result = runGuard();
    expect(isObservable(result)).toBe(true);

    const pending = firstValueFrom(result as Observable<boolean | UrlTree>);
    opListSignal.set([buildOp('op-1')]);
    statusSignal.set('resolved');
    TestBed.tick();

    const resolved = await pending;
    expect((resolved as UrlTree).toString()).toBe('/app/op-1/accueil');
    expect(setPreferredOpSpy).toHaveBeenCalledWith('op-1');
  });

  it('should allow access when the OP list fails to load', async () => {
    statusSignal.set('loading');

    const result = runGuard();
    const pending = firstValueFrom(result as Observable<boolean | UrlTree>);
    statusSignal.set('error');
    TestBed.tick();

    expect(await pending).toBe(true);
    expect(setPreferredOpSpy).not.toHaveBeenCalled();
  });
});
