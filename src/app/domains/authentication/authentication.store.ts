import { computed, inject } from '@angular/core';
import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import {
  InviteBatchResponse,
  OrganismeExclu,
  PERMISSION_ACTION,
  PERMISSION_MODULE,
  PermissionAction,
  PermissionModule,
  User,
  UserPermissionsMap,
  UserPreferences,
  UserPreferencesResponse,
} from './authentication.models';
import { AuthenticationApiService } from './authentication.api';
import { hasPermissions as checkPermissions } from './permissions.utils';

interface AuthenticationState {
  loggedIn: boolean;
  authChecked: boolean;
  user: User | null;
  userPermissions: UserPermissionsMap | null;
  error: { status: number | null; message: string | null };
  accessTokenExpiresAt: number | null;
  firstConnectionSuccess: boolean;
  firstConnectionError: string | null;
  organismeExclu: OrganismeExclu | null;
}

const initialState: AuthenticationState = {
  loggedIn: false,
  authChecked: false,
  user: null,
  userPermissions: null,
  error: { status: null, message: null },
  accessTokenExpiresAt: null,
  firstConnectionSuccess: false,
  firstConnectionError: null,
  organismeExclu: null,
};

export const AuthenticationStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps(() => ({
    _authApi: inject(AuthenticationApiService),
  })),
  withComputed((store) => ({
    isAuthenticated: computed(
      () =>
        store.user() !== null && store.loggedIn() && (store.user()?.isActive ?? false),
    ),
    connectedUser: computed(() => store.user()),
    connectedUserId: computed(() => store.user()?.id),
    connectedUserEmail: computed(() => {
      return store.user()?.email;
    }),
    connectedUserInitials: computed(() => {
      const user = store.user();
      if (!user) return '';
      const words = `${user.prenom} ${user.nom}`.split(' ').slice(0, 2);
      return words.map((w) => w[0]).join('');
    }),
    errorMessage: computed(() => {
      const error = store.error();
      return error.status === 403 ? error.message : null;
    }),
    canWriteAdministration: computed(() =>
      checkPermissions(
        store.userPermissions(),
        PERMISSION_MODULE.ADMINISTRATION,
        PERMISSION_ACTION.WRITE,
        null,
      ),
    ),
  })),
  withMethods((store) => ({
    setLoginState(user: User, expiresAt?: number): void {
      patchState(store, {
        user,
        loggedIn: true,
        authChecked: true,
        error: { status: null, message: null },
        organismeExclu: null,
        accessTokenExpiresAt: expiresAt ?? store.accessTokenExpiresAt(),
      });
    },
    async loadPermissions(): Promise<void> {
      const response = await store._authApi.getMyPermissions();
      patchState(store, { userPermissions: response.permissions });
    },
    hasPermissions(
      module: PermissionModule,
      action: PermissionAction,
      opId: string | null,
    ): boolean {
      return checkPermissions(store.userPermissions(), module, action, opId);
    },
    setLoginError(error: { status: number; message: string }): void {
      patchState(store, { authChecked: true, error });
    },
    setOrganismeExclu(organismeExclu: OrganismeExclu): void {
      patchState(store, { authChecked: true, organismeExclu });
    },
    setFirstConnectionSuccess(): void {
      patchState(store, { firstConnectionSuccess: true, firstConnectionError: null });
    },
    setFirstConnectionError(error: string): void {
      patchState(store, { firstConnectionSuccess: false, firstConnectionError: error });
    },
    reset(): void {
      patchState(store, initialState);
    },
  })),
  withMutations((store) => ({
    sendInvitations: httpMutation<string[], InviteBatchResponse>({
      request: (emails) => store._authApi.inviteBatch(emails),
    }),
    updatePreferences: httpMutation<UserPreferences, UserPreferencesResponse>({
      request: (preferences) => store._authApi.updatePreferences(preferences),
      onSuccess: ({ preferences }) => {
        const user = store.user();
        if (user) {
          patchState(store, { user: { ...user, preferences } });
        }
      },
    }),
  })),
);
