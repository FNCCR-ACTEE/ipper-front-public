import { ApplicationRef, provideZonelessChangeDetection, resource } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UserPermissionsApiService } from './user-permissions.api';
import {
  EMPTY_USER_PERMISSIONS_MATRIX,
  UserPermissionsMatrixResponse,
} from './user-permissions.models';
import { UserPermissionsStore } from './user-permissions.store';

describe('UserPermissionsStore', () => {
  const loader = vi.fn<() => Promise<UserPermissionsMatrixResponse>>();

  const setup = async (): Promise<InstanceType<typeof UserPermissionsStore>> => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: UserPermissionsApiService,
          useFactory: () => ({
            userPermissionsMatrixResource: resource({
              loader,
              defaultValue: EMPTY_USER_PERMISSIONS_MATRIX,
            }),
          }),
        },
      ],
    });
    const store = TestBed.inject(UserPermissionsStore);
    await TestBed.inject(ApplicationRef).whenStable();
    return store;
  };

  beforeEach(() => {
    loader.mockReset();
  });

  it('should expose the matrix and its roles', async () => {
    const matrix: UserPermissionsMatrixResponse = {
      roles: { reader: {} } as unknown as UserPermissionsMatrixResponse['roles'],
      modules: [],
      permissions: [],
    };
    loader.mockResolvedValue(matrix);

    const store = await setup();

    expect(store.matrix()).toEqual(matrix);
    expect(store.getRoles()).toEqual(['reader']);
  });

  it('should expose an empty matrix instead of throwing when the API is in error', async () => {
    loader.mockRejectedValue(new Error('500'));

    const store = await setup();

    expect(store.matrix()).toEqual(EMPTY_USER_PERMISSIONS_MATRIX);
    expect(store.getRoles()).toEqual([]);
  });
});
