import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ApiBaseService } from '@core/services/api-base.service';
import { AuthenticationStore } from './authentication.store';
import { MOCK_USER } from './authentication.mock';
import {
  InviteBatchResponse,
  PERMISSION_MODULE,
  UserPermissionsMap,
} from './authentication.models';

describe('AuthenticationStore', () => {
  let store: InstanceType<typeof AuthenticationStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(AuthenticationStore);
  });

  describe('initial state', () => {
    it('should have default values', () => {
      expect(store.loggedIn()).toBe(false);
      expect(store.authChecked()).toBe(false);
      expect(store.user()).toBeNull();
      expect(store.userPermissions()).toBeNull();
      expect(store.error()).toEqual({ status: null, message: null });
      expect(store.accessTokenExpiresAt()).toBeNull();
      expect(store.firstConnectionSuccess()).toBe(false);
      expect(store.firstConnectionError()).toBeNull();
      expect(store.sendInvitationsIsPending()).toBe(false);
    });
  });

  describe('computed signals', () => {
    it('isAuthenticated should return false when no user', () => {
      expect(store.isAuthenticated()).toBe(false);
    });

    it('isAuthenticated should return true when user is active and logged in', () => {
      store.setLoginState(MOCK_USER);
      expect(store.isAuthenticated()).toBe(true);
    });

    it('isAuthenticated should return false when user is inactive', () => {
      store.setLoginState({ ...MOCK_USER, isActive: false });
      expect(store.isAuthenticated()).toBe(false);
    });

    it('connectedUser should return the user', () => {
      store.setLoginState(MOCK_USER);
      expect(store.connectedUser()).toEqual(MOCK_USER);
    });

    it('connectedUserId should return the user id', () => {
      store.setLoginState(MOCK_USER);
      expect(store.connectedUserId()).toBe('1');
    });

    it('connectedUserEmail should return the user email', () => {
      store.setLoginState(MOCK_USER);
      expect(store.connectedUserEmail()).toBe('test@test.fr');
    });

    it('connectedUserInitials should return initials', () => {
      store.setLoginState(MOCK_USER);
      expect(store.connectedUserInitials()).toBe('TT');
    });

    it('connectedUserInitials should return empty string when no user', () => {
      expect(store.connectedUserInitials()).toBe('');
    });

    it('errorMessage should return message for 403 errors', () => {
      store.setLoginError({ status: 403, message: 'Forbidden' });
      expect(store.errorMessage()).toBe('Forbidden');
    });

    it('errorMessage should return null for non-403 errors', () => {
      store.setLoginError({ status: 401, message: 'Unauthorized' });
      expect(store.errorMessage()).toBeNull();
    });
  });

  describe('logIn', () => {
    it('should set user and mark as logged in and checked', () => {
      store.setLoginState(MOCK_USER);
      expect(store.user()).toEqual(MOCK_USER);
      expect(store.loggedIn()).toBe(true);
      expect(store.authChecked()).toBe(true);
      expect(store.error()).toEqual({ status: null, message: null });
    });

    it('should store expiresAt when provided', () => {
      store.setLoginState(MOCK_USER, 12345);
      expect(store.accessTokenExpiresAt()).toBe(12345);
    });

    it('should keep previous expiresAt when not provided', () => {
      store.setLoginState(MOCK_USER, 12345);
      store.setLoginState({ ...MOCK_USER, email: 'new@test.fr' });
      expect(store.accessTokenExpiresAt()).toBe(12345);
    });
  });

  describe('logInError', () => {
    it('should set error and mark as checked', () => {
      store.setLoginError({ status: 401, message: 'Bad credentials' });
      expect(store.authChecked()).toBe(true);
      expect(store.error()).toEqual({ status: 401, message: 'Bad credentials' });
    });
  });

  describe('setFirstConnectionSuccess', () => {
    it('should set firstConnectionSuccess to true and clear error', () => {
      store.setFirstConnectionError('some error');
      store.setFirstConnectionSuccess();
      expect(store.firstConnectionSuccess()).toBe(true);
      expect(store.firstConnectionError()).toBeNull();
    });
  });

  describe('setFirstConnectionError', () => {
    it('should set error and firstConnectionSuccess to false', () => {
      store.setFirstConnectionError('Connection failed');
      expect(store.firstConnectionSuccess()).toBe(false);
      expect(store.firstConnectionError()).toBe('Connection failed');
    });
  });

  describe('loadPermissions / hasPermissions', () => {
    const opId = '219400801';
    const emptyOp = {
      isInherited: false,
      sitesBatiments: [],
      energiesPdl: [],
      eclairagePublic: [],
      flotteVehicules: [],
      gestionEquipe: [],
      gestionMandats: [],
      administration: [],
    };

    async function loadPermissions(permissions: UserPermissionsMap): Promise<void> {
      const httpTesting = TestBed.inject(HttpTestingController);
      const promise = store.loadPermissions();
      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-permissions/mine'),
      );
      req.flush({ userId: 'u1', permissions });
      await promise;
    }

    it('should store permissions and expose them via the signal', async () => {
      const permissions: UserPermissionsMap = {
        global: { ...emptyOp, administration: ['read'] },
      };
      await loadPermissions(permissions);
      expect(store.userPermissions()).toEqual(permissions);
    });

    it('hasPermissions should return false when permissions are not loaded', () => {
      expect(store.hasPermissions(PERMISSION_MODULE.ADMINISTRATION, 'read', null)).toBe(
        false,
      );
    });

    it('hasPermissions should return true for a granted global action', async () => {
      await loadPermissions({
        global: { ...emptyOp, administration: ['read', 'write'] },
      });
      expect(store.hasPermissions(PERMISSION_MODULE.ADMINISTRATION, 'write', null)).toBe(
        true,
      );
    });

    it('canWriteAdministration should follow the global administration write permission', async () => {
      expect(store.canWriteAdministration()).toBe(false);

      await loadPermissions({ global: { ...emptyOp, administration: ['read'] } });
      expect(store.canWriteAdministration()).toBe(false);

      await loadPermissions({
        global: { ...emptyOp, administration: ['read', 'write'] },
      });
      expect(store.canWriteAdministration()).toBe(true);
    });

    it('hasPermissions should return true for a granted op-scoped action', async () => {
      await loadPermissions({
        [opId]: { ...emptyOp, gestionEquipe: ['read'] },
      });
      expect(store.hasPermissions(PERMISSION_MODULE.GESTION_EQUIPE, 'read', opId)).toBe(
        true,
      );
    });

    it('hasPermissions should return false for an unrelated opId', async () => {
      await loadPermissions({
        [opId]: { ...emptyOp, gestionEquipe: ['read'] },
      });
      expect(
        store.hasPermissions(PERMISSION_MODULE.GESTION_EQUIPE, 'read', 'other-op'),
      ).toBe(false);
    });
  });

  describe('reset', () => {
    it('should reset to initial state', async () => {
      const httpTesting = TestBed.inject(HttpTestingController);
      store.setLoginState(MOCK_USER, 12345);
      const promise = store.loadPermissions();
      httpTesting.expectOne(ApiBaseService.buildApiUrl('user-permissions/mine')).flush({
        userId: 'u1',
        permissions: {
          global: {
            isInherited: false,
            sitesBatiments: [],
            energiesPdl: [],
            eclairagePublic: [],
            flotteVehicules: [],
            gestionEquipe: [],
            gestionMandats: [],
            administration: ['read'],
          },
        },
      });
      await promise;
      store.reset();
      expect(store.loggedIn()).toBe(false);
      expect(store.authChecked()).toBe(false);
      expect(store.user()).toBeNull();
      expect(store.userPermissions()).toBeNull();
      expect(store.accessTokenExpiresAt()).toBeNull();
    });
  });

  describe('updatePreferences', () => {
    it('should send the preferences and keep the merged ones on the user', async () => {
      const httpTesting = TestBed.inject(HttpTestingController);
      store.setLoginState({ ...MOCK_USER, preferences: { encartDataHidden: true } });

      const promise = store.updatePreferences({ tutoBienvenueVu: true });

      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('auth/me/preferences'),
      );
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({ preferences: { tutoBienvenueVu: true } });
      req.flush({ preferences: { encartDataHidden: true, tutoBienvenueVu: true } });
      await promise;

      expect(store.user()?.preferences).toEqual({
        encartDataHidden: true,
        tutoBienvenueVu: true,
      });
      httpTesting.verify();
    });

    it('should leave the user untouched when the request fails', async () => {
      const httpTesting = TestBed.inject(HttpTestingController);
      store.setLoginState({ ...MOCK_USER, preferences: {} });

      const promise = store.updatePreferences({ tutoBienvenueVu: true });
      httpTesting
        .expectOne(ApiBaseService.buildApiUrl('auth/me/preferences'))
        .flush('Server Error', { status: 500, statusText: 'Server Error' });
      await promise;

      expect(store.user()?.preferences).toEqual({});
      httpTesting.verify();
    });
  });

  describe('sendInvitations', () => {
    it('should post the addresses and return the queued result', async () => {
      const httpTesting = TestBed.inject(HttpTestingController);
      const response: InviteBatchResponse = {
        total: 3,
        queued: 2,
        failedEmails: ['c@test.fr'],
      };

      const promise = store.sendInvitations(['a@test.fr', 'b@test.fr', 'c@test.fr']);
      expect(store.sendInvitationsIsPending()).toBe(true);

      const req = httpTesting.expectOne(ApiBaseService.buildApiUrl('users/invite/batch'));
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        emails: ['a@test.fr', 'b@test.fr', 'c@test.fr'],
      });
      req.flush(response, { status: 202, statusText: 'Accepted' });

      expect(await promise).toEqual({ status: 'success', value: response });
      expect(store.sendInvitationsIsPending()).toBe(false);
      httpTesting.verify();
    });

    it('should return the error when the queue is unavailable', async () => {
      const httpTesting = TestBed.inject(HttpTestingController);

      const promise = store.sendInvitations(['a@test.fr']);
      httpTesting
        .expectOne(ApiBaseService.buildApiUrl('users/invite/batch'))
        .flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });

      const result = await promise;
      expect(result.status).toBe('error');
      expect(result.status === 'error' && result.error).toBeInstanceOf(HttpErrorResponse);
      expect(store.sendInvitationsIsPending()).toBe(false);
      httpTesting.verify();
    });
  });
});
