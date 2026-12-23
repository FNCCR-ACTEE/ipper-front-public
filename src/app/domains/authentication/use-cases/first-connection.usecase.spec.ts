import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { OpStore } from '@domains/op/op.store';
import { AuthenticationApiService } from '../authentication.api';
import { AuthenticationStore } from '../authentication.store';
import { FirstConnectionUseCase } from './first-connection.usecase';
import { OP, TypeOP } from '../../op/op.models';

describe('FirstConnectionUseCase', () => {
  let useCase: FirstConnectionUseCase;
  let apiSpy: { completeFirstConnection: Mock };
  let authStore: InstanceType<typeof AuthenticationStore>;

  beforeEach(() => {
    apiSpy = {
      completeFirstConnection: vi
        .fn()
        .mockName('AuthenticationApiService.completeFirstConnection'),
    };

    TestBed.configureTestingModule({
      providers: [
        FirstConnectionUseCase,
        { provide: AuthenticationApiService, useValue: apiSpy },
        {
          provide: OpStore,
          useValue: { reloadOpList: vi.fn().mockResolvedValue(undefined) },
        },
      ],
    });

    useCase = TestBed.inject(FirstConnectionUseCase);
    authStore = TestBed.inject(AuthenticationStore);
  });

  it('should return first organisme id on success', async () => {
    const op: OP = { id: 'op-1', nom: 'Test OP', typeOp: TypeOP.COMMUNE, children: [] };
    apiSpy.completeFirstConnection.mockResolvedValue({
      userId: 'user-1',
      organismes: [op],
    });

    const result = await useCase.execute(
      'user-1',
      { opId: 'op-1', role: 'editor' },
      true,
    );

    expect(result).toBe('op-1');
    expect(apiSpy.completeFirstConnection).toHaveBeenCalledWith(
      'user-1',
      { opId: 'op-1', role: 'editor' },
      true,
    );
  });

  it('should set first connection success in store', async () => {
    apiSpy.completeFirstConnection.mockResolvedValue({
      userId: 'user-1',
      organismes: [{ id: 'op-1', nom: 'Test OP', typeOp: TypeOP.COMMUNE, children: [] }],
    });

    await useCase.execute('user-1', { opId: 'op-1', role: 'editor' }, true);

    expect(authStore.firstConnectionSuccess()).toBe(true);
    expect(authStore.firstConnectionError()).toBeNull();
  });

  it('should set error from error.detail on API failure', async () => {
    apiSpy.completeFirstConnection.mockRejectedValue({
      error: { detail: 'Connection failed' },
    });

    const result = await useCase.execute(
      'user-1',
      { opId: 'op-1', role: 'editor' },
      true,
    );

    expect(result).toBeNull();
    expect(authStore.firstConnectionSuccess()).toBe(false);
    expect(authStore.firstConnectionError()).toBe('Connection failed');
  });

  it('should fallback to error.message when no detail', async () => {
    apiSpy.completeFirstConnection.mockRejectedValue(new Error('Network error'));

    const result = await useCase.execute(
      'user-1',
      { opId: 'op-1', role: 'editor' },
      true,
    );

    expect(result).toBeNull();
    expect(authStore.firstConnectionError()).toBe('Network error');
  });

  it('should use default message when error has no detail or message', async () => {
    apiSpy.completeFirstConnection.mockRejectedValue({});

    const result = await useCase.execute(
      'user-1',
      { opId: 'op-1', role: 'editor' },
      true,
    );

    expect(result).toBeNull();
    expect(authStore.firstConnectionError()).toBe('Erreur lors de la création du compte');
  });
});
