import { TestBed } from '@angular/core/testing';
import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { OpFormValue } from '@shared/modals/user-modification/user-modification.service';
import { ApiBaseService } from '@core/services/api-base.service';
import { USER_ROLE } from '@domains/authentication/authentication.models';
import { TypeOP } from '@domains/op/op.models';
import { UtilisateurStore } from './utilisateur.store';
import { UsersResponse } from './utilisateurs.models';

describe('UtilisateurStore', () => {
  const userResponseMock: UsersResponse = {
    items: [
      {
        id: 'test',
        prenom: 'test',
        nom: 'test',
        email: 'test@test.fr',
        isActive: true,
        isPending: false,
        createdAt: '2025-05-14T08:05:09.593245Z',
        updatedAt: '2025-05-14T08:05:09.593245Z',
        lastLoginAt: '2025-05-15T10:30:00.000000Z',
        nombreConnexions: 12,
        cguAcceptedAt: '2025-05-14T08:10:00.000000Z',
        apiEntrepriseStatut: null,
        apiEntrepriseNom: null,
        proconnectSiret: '1234567890',
        roles: {
          '30697': {
            role: USER_ROLE.ADMIN,
            isInherited: false,
            opDetail: { nom: 'test', typeOp: TypeOP.COMMUNE },
          },
          '56241': {
            role: USER_ROLE.USER,
            isInherited: false,
            opDetail: { nom: 'test', typeOp: TypeOP.COMMUNE },
          },
          '56247': {
            role: USER_ROLE.ADMIN,
            isInherited: false,
            opDetail: { nom: 'test', typeOp: TypeOP.COMMUNE },
          },
        },
      },
      {
        id: 'test1',
        prenom: 'test1',
        nom: 'test1',
        email: 'test@ftest.fr',
        isActive: false,
        isPending: true,
        createdAt: '2025-04-25T08:05:40.953934Z',
        updatedAt: '2025-04-25T08:05:40.953934Z',
        lastLoginAt: null,
        nombreConnexions: 0,
        cguAcceptedAt: null,
        apiEntrepriseStatut: null,
        apiEntrepriseNom: null,
        proconnectSiret: '124567890',
        roles: {},
      },
    ],
    total: 2,
    page: 1,
    pageSize: 100,
    totalPages: 1,
  };

  // Attend que le travail async en cours (resource loaders, mutations) se stabilise
  // et que l'état résultant se propage.
  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  // Draine la file des microtâches sans attendre la stabilité de l'application.
  // Utile quand un loader enchaîne une requête sur une microtâche et qu'on veut
  // enregistrer cette requête alors qu'elle est encore en vol (donc app non stable).
  const flushMicrotasks = () => new Promise<void>((resolve) => setTimeout(resolve));

  const setup = async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideZonelessChangeDetection(),
      ],
    });
    const utilisateurStore = TestBed.inject(UtilisateurStore);
    const httpTesting = TestBed.inject(HttpTestingController);
    expect(utilisateurStore).toBeDefined();
    TestBed.tick(); // Fire the resource loader so the request is registered
    const req = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('users')}?page=1&pageSize=100&parentsOnly=true`,
    );
    expect(req.request.method).toBe('GET');
    req.flush(userResponseMock);
    await whenStable();

    return {
      utilisateurStore,
      httpTesting,
    };
  };

  it('should have correct initial state', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideZonelessChangeDetection(),
      ],
    });
    const utilisateurStore = TestBed.inject(UtilisateurStore);

    expect(utilisateurStore.total()).toBe(0);
    expect(utilisateurStore.totalPages()).toBe(0);
    expect(utilisateurStore.page()).toBe(1);
    expect(utilisateurStore.pageSize()).toBe(100);
    expect(utilisateurStore.selectedUser()).toBeNull();
    expect(utilisateurStore.entities()).toEqual([]);
  });

  it('should load users returned by the server', async () => {
    const { utilisateurStore, httpTesting } = await setup();

    expect(utilisateurStore.entities()).toEqual(userResponseMock.items);
    expect(utilisateurStore.entities()).toHaveLength(userResponseMock.items.length);
    // Note: total, page and totalPages are not synced from API with withEntityResources

    httpTesting.verify();
  });

  it('should patch the user when updated user action occured', async () => {
    const { utilisateurStore, httpTesting } = await setup();
    const userToBeUpdate: {
      values: OpFormValue;
    } = {
      values: {
        userId: 'test1',
        admin: false,
        isActive: true,
        isPending: false,
        roles: [
          {
            opId: '56247',
            role: USER_ROLE.ADMIN,
            name: 'test',
          },
        ],
      },
    };
    const userPatchResponseMock = {
      id: 'test1',
      prenom: 'test1',
      nom: 'test1',
      email: 'test@ftest.fr',
      isActive: true,
      isPending: false,
      createdAt: '2025-04-25T08:05:40.953934Z',
      updatedAt: '2025-04-25T08:05:40.953934Z',
      proconnectSiret: '124567890',
      roles: {
        '56247': {
          role: USER_ROLE.ADMIN,
          isInherited: false,
          opDetail: { nom: 'test', typeOp: TypeOP.COMMUNE },
        },
      },
    };

    // The mutation request is emitted synchronously on the call
    const promise = utilisateurStore.update(userToBeUpdate.values);
    const req = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl(`users/${userToBeUpdate.values.userId}`)}`,
    );
    expect(req.request.method).toBe('PATCH');
    req.flush(userPatchResponseMock);
    await promise;
    await whenStable();
    const users = utilisateurStore.entities();
    expect(users).toHaveLength(2);
    const userUpdated = utilisateurStore
      .entities()
      .find((user) => user.id === userToBeUpdate.values.userId);
    expect(userUpdated?.isActive).toBe(userToBeUpdate.values.isActive);
    const hasIpperAdmin = Object.values(userUpdated?.roles ?? {}).some(
      (r) => r.role === USER_ROLE.IPPER_ADMIN,
    );
    expect(hasIpperAdmin).toBe(userToBeUpdate.values.admin);
    const updatedRoleEntries = Object.entries(userUpdated?.roles ?? {});
    expect(updatedRoleEntries).toHaveLength(1);
    const [updatedOpId, updatedRole] = updatedRoleEntries[0];
    expect(updatedOpId).toBe(userToBeUpdate.values.roles[0].opId);
    expect(updatedRole.role).toBe(userToBeUpdate.values.roles[0].role);
    expect(updatedRole.opDetail?.nom).toBe(userToBeUpdate.values.roles[0].name);

    httpTesting.verify();
  });

  it('should select a user when selectById method is called', async () => {
    const { utilisateurStore, httpTesting } = await setup();

    expect(utilisateurStore.selectedUser()).toBeNull();

    utilisateurStore.selectById('test');
    expect(utilisateurStore.selectedUser()).toEqual(userResponseMock.items[0]);

    utilisateurStore.selectById('test1');
    expect(utilisateurStore.selectedUser()).toEqual(userResponseMock.items[1]);

    httpTesting.verify();
  });

  it('should delete a user when deleteUser is called', async () => {
    const { utilisateurStore, httpTesting } = await setup();

    utilisateurStore.selectById('test');
    expect(utilisateurStore.selectedUser()).toEqual(userResponseMock.items[0]);
    expect(utilisateurStore.entities()).toHaveLength(2);

    const promise = utilisateurStore.delete('test');

    const deleteReq = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('users/test')}`,
    );
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
    await promise;
    await whenStable();

    expect(utilisateurStore.entities()).toHaveLength(1);
    expect(
      utilisateurStore.entities().find((user) => user.id === 'test'),
    ).toBeUndefined();

    httpTesting.verify();
  });

  it('should activate a pending user and update the entity', async () => {
    const { utilisateurStore, httpTesting } = await setup();

    const promise = utilisateurStore.activate('test1');

    const activateReq = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('users/test1/activate')}`,
    );
    expect(activateReq.request.method).toBe('POST');
    activateReq.flush({ ...userResponseMock.items[1], isActive: true, isPending: false });
    const result = await promise;
    await whenStable();

    expect(result.status).toBe('success');
    expect(utilisateurStore.entityMap()['test1']).toMatchObject({
      isActive: true,
      isPending: false,
    });

    httpTesting.verify();
  });

  it('should remove entity after successful delete when no user is selected', async () => {
    const { utilisateurStore, httpTesting } = await setup();

    expect(utilisateurStore.selectedUser()).toBeNull();
    expect(utilisateurStore.entities()).toHaveLength(2);

    const promise = utilisateurStore.delete('test');

    const deleteReq = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('users/test')}`,
    );
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
    await promise;
    await whenStable();

    expect(utilisateurStore.entities()).toHaveLength(1);
    expect(
      utilisateurStore.entities().find((user) => user.id === 'test'),
    ).toBeUndefined();
    expect(utilisateurStore.selectedUser()).toBeNull();

    httpTesting.verify();
  });

  it('should handle selectById with invalid ID gracefully', async () => {
    const { utilisateurStore, httpTesting } = await setup();

    expect(utilisateurStore.selectedUser()).toBeNull();
    expect(utilisateurStore.entities()).toHaveLength(2);

    // ID that doesn't exist should set selectedUser to null
    utilisateurStore.selectById('non-existent-id');
    expect(utilisateurStore.selectedUser()).toBeNull();

    utilisateurStore.selectById('');
    expect(utilisateurStore.selectedUser()).toBeNull();

    httpTesting.verify();
  });

  it('should load and concatenate users from every page', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideZonelessChangeDetection(),
      ],
    });
    const utilisateurStore = TestBed.inject(UtilisateurStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    // Mock response for page 1 indicating there are 2 pages total
    const page1Response: UsersResponse = {
      items: [userResponseMock.items[0]],
      total: 3,
      page: 1,
      pageSize: 100,
      totalPages: 2,
    };

    // Mock response for page 2
    const page2Response: UsersResponse = {
      items: [
        {
          id: 'test2',
          prenom: 'test2',
          nom: 'test2',
          email: 'test2@test.fr',
          isActive: true,
          isPending: false,
          createdAt: '2025-05-14T08:05:09.593245Z',
          updatedAt: '2025-05-14T08:05:09.593245Z',
          lastLoginAt: '2025-05-14T09:00:00.000000Z',
          nombreConnexions: 3,
          cguAcceptedAt: '2025-05-14T08:10:00.000000Z',
          apiEntrepriseStatut: null,
          apiEntrepriseNom: null,
          proconnectSiret: '2234567890',
          roles: {},
        },
      ],
      total: 3,
      page: 2,
      pageSize: 100,
      totalPages: 2,
    };

    // First request (page 1) to get total pages
    TestBed.tick(); // Fire the resource loader
    const req1 = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('users')}?page=1&pageSize=100&parentsOnly=true`,
    );
    expect(req1.request.method).toBe('GET');
    req1.flush(page1Response);
    // Le loader enchaîne la requête page 2 sur une microtâche une fois la page 1
    // résolue : on draine la file pour que cette requête soit enregistrée.
    await flushMicrotasks();

    // Second request (page 2) is chained sequentially once page 1 resolved
    const req2 = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('users')}?page=2&pageSize=100&parentsOnly=true`,
    );
    expect(req2.request.method).toBe('GET');
    req2.flush(page2Response);
    await whenStable();

    // Verify all users from both pages are loaded
    expect(utilisateurStore.entities()).toHaveLength(2);
    expect(utilisateurStore.entities()[0].id).toBe('test');
    expect(utilisateurStore.entities()[1].id).toBe('test2');
    // Note: total is not synced from API with withEntityResources

    httpTesting.verify();
  });

  it('should update roles via one PATCH per changed role, then reload once', async () => {
    const { utilisateurStore, httpTesting } = await setup();

    const promise = utilisateurStore.updateUserRoles({
      userId: 'test',
      roles: [
        { opId: '30697', role: USER_ROLE.USER },
        { opId: '56241', role: USER_ROLE.ADMIN },
      ],
    });

    const req1 = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('user-roles')}?userId=test&opId=30697&cascadeToDescendants=true`,
    );
    expect(req1.request.method).toBe('PATCH');
    expect(req1.request.body).toEqual({ role: USER_ROLE.USER });

    const req2 = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('user-roles')}?userId=test&opId=56241&cascadeToDescendants=true`,
    );
    expect(req2.request.method).toBe('PATCH');
    expect(req2.request.body).toEqual({ role: USER_ROLE.ADMIN });

    req1.flush(null);
    req2.flush(null);
    const result = await promise;
    expect(result.status).toBe('success');

    // Un seul reload commun après le batch (capte la cascade descendants)
    TestBed.tick();
    const reloadReq = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('users')}?page=1&pageSize=100&parentsOnly=true`,
    );
    expect(reloadReq.request.method).toBe('GET');
    reloadReq.flush({
      ...userResponseMock,
      items: [
        {
          ...userResponseMock.items[0],
          roles: {
            ...userResponseMock.items[0].roles,
            '30697': {
              ...userResponseMock.items[0].roles['30697'],
              role: USER_ROLE.USER,
            },
            '56241': {
              ...userResponseMock.items[0].roles['56241'],
              role: USER_ROLE.ADMIN,
            },
          },
        },
        userResponseMock.items[1],
      ],
    });
    await whenStable();

    const updated = utilisateurStore.entities().find((u) => u.id === 'test');
    expect(updated?.roles['30697']?.role).toBe(USER_ROLE.USER);
    expect(updated?.roles['56241']?.role).toBe(USER_ROLE.ADMIN);

    httpTesting.verify();
  });

  it('should return an error and reload once when a role update fails', async () => {
    const { utilisateurStore, httpTesting } = await setup();

    const promise = utilisateurStore.updateUserRoles({
      userId: 'test',
      roles: [{ opId: '30697', role: USER_ROLE.USER }],
    });

    const req = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('user-roles')}?userId=test&opId=30697&cascadeToDescendants=true`,
    );
    expect(req.request.method).toBe('PATCH');
    req.flush('error', { status: 500, statusText: 'Server Error' });
    const result = await promise;
    expect(result.status).toBe('error');

    // Reload commun : restaure l'état serveur après le scénario optimiste
    TestBed.tick();
    const reloadReq = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('users')}?page=1&pageSize=100&parentsOnly=true`,
    );
    expect(reloadReq.request.method).toBe('GET');
    reloadReq.flush(userResponseMock);
    await whenStable();

    const restored = utilisateurStore.entities().find((u) => u.id === 'test');
    expect(restored?.roles['30697']?.role).toBe(USER_ROLE.ADMIN);

    httpTesting.verify();
  });

  describe('deleteUserRole', () => {
    it('should DELETE user-roles with the expected query params and remove the role locally', async () => {
      const { utilisateurStore, httpTesting } = await setup();

      const promise = utilisateurStore.deleteUserRole({
        userId: 'test',
        role: { opId: '30697', role: USER_ROLE.ADMIN },
      });

      const deleteReq = httpTesting.expectOne(
        `${ApiBaseService.buildApiUrl('user-roles')}?userId=test&opId=30697&role=admin&cascadeToDescendants=true`,
      );
      expect(deleteReq.request.method).toBe('DELETE');
      deleteReq.flush(null);
      await promise; // onSuccess triggers getUsersResource.reload()

      TestBed.tick(); // Fire the reload so the GET is registered
      const reloadReq = httpTesting.expectOne(
        `${ApiBaseService.buildApiUrl('users')}?page=1&pageSize=100&parentsOnly=true`,
      );
      expect(reloadReq.request.method).toBe('GET');
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- exclut la clé 30697 via rest
      const { '30697': _removed, ...remainingRoles } = userResponseMock.items[0].roles;
      reloadReq.flush({
        ...userResponseMock,
        items: [
          { ...userResponseMock.items[0], roles: remainingRoles },
          userResponseMock.items[1],
        ],
      });
      await whenStable();

      const updated = utilisateurStore.entities().find((u) => u.id === 'test');
      expect(updated?.roles['30697']).toBeUndefined();
      expect(updated?.roles['56241']).toBeDefined();

      httpTesting.verify();
    });

    it('should not call the API for an IPPER_ADMIN role', async () => {
      const { utilisateurStore, httpTesting } = await setup();

      const result = await utilisateurStore.deleteUserRole({
        userId: 'test',
        role: { opId: '30697', role: USER_ROLE.IPPER_ADMIN },
      });

      expect(result.status).toBe('error');
      httpTesting.expectNone(
        (req) => req.url.includes('user-roles') && req.method === 'DELETE',
      );

      httpTesting.verify();
    });

    it('should not call the API for an IPPER_EDITOR role', async () => {
      const { utilisateurStore, httpTesting } = await setup();

      const result = await utilisateurStore.deleteUserRole({
        userId: 'test',
        role: { opId: '30697', role: USER_ROLE.IPPER_EDITOR },
      });

      expect(result.status).toBe('error');
      httpTesting.expectNone(
        (req) => req.url.includes('user-roles') && req.method === 'DELETE',
      );

      httpTesting.verify();
    });
  });

  describe('addUserRole', () => {
    it('should POST user-roles with the expected query params and body, then reload', async () => {
      const { utilisateurStore, httpTesting } = await setup();

      const promise = utilisateurStore.addUserRole({
        userId: 'test',
        organisme: {
          id: '99999',
          nom: 'test',
          typeOp: TypeOP.COMMUNE,
          children: [],
        },
        role: USER_ROLE.ADMIN,
        cascadeToDescendants: false,
      });

      const addReq = httpTesting.expectOne(
        `${ApiBaseService.buildApiUrl('user-roles')}?userId=test&opId=99999&role=admin&cascadeToDescendants=false`,
      );
      expect(addReq.request.method).toBe('POST');
      expect(addReq.request.body).toEqual({ opId: '99999', role: USER_ROLE.ADMIN });
      addReq.flush(null);
      await promise; // onSuccess triggers getUsersResource.reload()

      TestBed.tick(); // Fire the reload so the GET is registered
      const reloadReq = httpTesting.expectOne(
        `${ApiBaseService.buildApiUrl('users')}?page=1&pageSize=100&parentsOnly=true`,
      );
      expect(reloadReq.request.method).toBe('GET');
      reloadReq.flush({
        ...userResponseMock,
        items: [
          {
            ...userResponseMock.items[0],
            roles: {
              ...userResponseMock.items[0].roles,
              '99999': {
                role: USER_ROLE.ADMIN,
                isInherited: false,
                opDetail: { nom: 'test', typeOp: TypeOP.COMMUNE },
              },
            },
          },
          userResponseMock.items[1],
        ],
      });
      await whenStable();

      const updated = utilisateurStore.entities().find((u) => u.id === 'test');
      expect(updated?.roles['99999']?.role).toBe(USER_ROLE.ADMIN);

      httpTesting.verify();
    });

    it('should forward cascadeToDescendants=true in the query params', async () => {
      const { utilisateurStore, httpTesting } = await setup();

      const promise = utilisateurStore.addUserRole({
        userId: 'test',
        organisme: {
          id: '99999',
          nom: 'test',
          typeOp: TypeOP.COMMUNE,
          children: [],
        },
        role: USER_ROLE.ADMIN,
        cascadeToDescendants: true,
      });

      const addReq = httpTesting.expectOne(
        `${ApiBaseService.buildApiUrl('user-roles')}?userId=test&opId=99999&role=admin&cascadeToDescendants=true`,
      );
      expect(addReq.request.method).toBe('POST');
      addReq.flush(null);
      await promise;

      TestBed.tick();
      httpTesting
        .expectOne(
          `${ApiBaseService.buildApiUrl('users')}?page=1&pageSize=100&parentsOnly=true`,
        )
        .flush(userResponseMock);
      await whenStable();

      httpTesting.verify();
    });
  });
});
