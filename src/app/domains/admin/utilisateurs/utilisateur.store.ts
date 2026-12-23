import { inject } from '@angular/core';
import { from } from 'rxjs';
import {
  patchState,
  signalStore,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { removeEntity, updateEntity } from '@ngrx/signals/entities';
import { Dispatcher } from '@ngrx/signals/events';
import { OpFormValue } from '@shared/modals/user-modification/user-modification.service';
import { ModalService } from '@shared/components/modal/modal.service';
import { USER_ROLE } from '@domains/authentication/authentication.models';
import {
  httpMutation,
  MutationResult,
  rxMutation,
  withEntityResources,
  withMutations,
} from '@angular-architects/ngrx-toolkit';
import {
  AddUserRoleRequest,
  AdminUser,
  AdminUsersState,
  DeleteUserRoleRequest,
  UpdateUserRolesRequest,
  UserOrganisation,
  UserRolesResponse,
} from './utilisateurs.models';
import { UtilisateurApiService } from './utilisateur.api';
import { userRoleEvents } from './utilisateurs.events';

const initialAdminUsersState: AdminUsersState = {
  total: 0,
  totalPages: 0,
  page: 1,
  pageSize: 100, // Batch size per request (backend max limit)
  selectedUser: null,
  exportLoading: false,
};

export const UtilisateurStore = signalStore(
  { providedIn: 'root' },
  withState(initialAdminUsersState),
  withProps(() => ({
    _userApiService: inject(UtilisateurApiService),
    _modalService: inject(ModalService),
    _dispatcher: inject(Dispatcher),
  })),
  withEntityResources((store) => store._userApiService.getUsersResource),
  withMutations((store) => ({
    update: httpMutation<OpFormValue, AdminUser>({
      request: (payload: OpFormValue) => store._userApiService.updateUser(payload),
      onSuccess: (response) => {
        store._modalService.close();
        patchState(store, updateEntity({ id: response.id, changes: response }));
      },
    }),
    activate: httpMutation<string, AdminUser>({
      request: (userId: string) => store._userApiService.activateUser(userId),
      onSuccess: (response) => {
        patchState(store, updateEntity({ id: response.id, changes: response }));
      },
    }),
    delete: httpMutation<string, void>({
      request: (userId: string) => store._userApiService.deleteUser(userId),
      onSuccess: (_result, userId) => {
        patchState(store, removeEntity(userId));
        const selected = store.selectedUser();
        if (selected?.id === userId) {
          patchState(store, { selectedUser: null });
        }
      },
    }),
    _deleteUserRole: httpMutation<DeleteUserRoleRequest, void>({
      request: (payload: DeleteUserRoleRequest) => {
        const user = store.entityMap()[payload.userId];
        if (user) {
          const remainingRoles = { ...user.roles };
          delete remainingRoles[payload.role.opId];
          patchState(
            store,
            updateEntity({
              id: payload.userId,
              changes: { roles: remainingRoles },
            }),
          );
        }
        return store._userApiService.deleteUserRole(payload.userId, payload.role);
      },
      onSuccess: () => {
        store._userApiService.getUsersResource.reload();
      },
      onError: () => {
        // Vu qu'il s'agit d'un scénario optimiste, le store a été mis
        // à jour avant la réponse http pour améliorer l'experience utilisateur.
        // En cas d'erreur, il faut donc revenir dans un état cohérent
        store._userApiService.getUsersResource.reload();
      },
    }),
  })),
  withMethods((store) => ({
    reload(): void {
      store._userApiService.getUsersResource.reload();
    },
    async launchExport(): Promise<void> {
      patchState(store, { exportLoading: true });
      try {
        await store._userApiService.downloadUsersExport();
      } finally {
        patchState(store, { exportLoading: false });
      }
    },
    selectById(id: string): void {
      const user = store.entities().find((u) => u.id === id);
      patchState(store, {
        selectedUser: user ?? null,
      });
    },
    getUserRolesTree(userId: string): Promise<UserRolesResponse> {
      return store._userApiService.getUserRolesTree(userId);
    },
    getUser(userId: string): Promise<AdminUser> {
      return store._userApiService.getUser(userId);
    },
    getUserOrganisation(userId: string): Promise<UserOrganisation> {
      return store._userApiService.getUserOrganisation(userId);
    },
    updateUserRoles: rxMutation<UpdateUserRolesRequest, void>({
      operation: (payload: UpdateUserRolesRequest) => {
        const user = store.entityMap()[payload.userId];
        if (user) {
          const roles = { ...user.roles };
          for (const { opId, role } of payload.roles) {
            if (roles[opId]) {
              roles[opId] = { ...roles[opId], role };
            }
          }
          patchState(store, updateEntity({ id: payload.userId, changes: { roles } }));
        }
        return from(store._userApiService.patchUserRoles(payload.userId, payload.roles));
      },
      onSuccess: () => {
        store._userApiService.getUsersResource.reload();
      },
      onError: () => {
        // Scénario optimiste : le store a été mis à jour avant la réponse http.
        // En cas d'erreur, il faut donc revenir dans un état cohérent.
        store._userApiService.getUsersResource.reload();
      },
    }),
    deleteUserRole(payload: DeleteUserRoleRequest): Promise<MutationResult<void>> {
      if (
        payload.role.role === USER_ROLE.IPPER_EDITOR ||
        payload.role.role === USER_ROLE.IPPER_ADMIN
      ) {
        return Promise.resolve({
          status: 'error',
          error: new Error(
            'Impossible de supprimer un rôle éditeur ou super administrateur',
          ),
        });
      }
      return store._deleteUserRole(payload);
    },
    addUserRole: httpMutation<AddUserRoleRequest, void>({
      request: (param) => {
        const user = store.entityMap()[param.userId];
        if (user) {
          patchState(
            store,
            updateEntity({
              id: param.userId,
              changes: {
                roles: {
                  ...user.roles,
                  [param.organisme.id]: {
                    role: param.role,
                    isInherited: false,
                    opDetail: {
                      nom: param.organisme.nom,
                      typeOp: param.organisme.typeOp,
                    },
                  },
                },
              },
            }),
          );
        }
        return store._userApiService.addUserRole(
          param.userId,
          {
            opId: param.organisme.id,
            role: param.role,
          },
          param.cascadeToDescendants,
        );
      },
      onSuccess: () => {
        store._userApiService.getUsersResource.reload();
        store._dispatcher.dispatch(userRoleEvents.updated());
      },
      onError: () => {
        // Vu qu'il s'agit d'un scénario optimiste, le store a été mis
        // à jour avant la réponse http pour améliorer l'experience utilisateur.
        // En cas d'erreur, il faut donc revenir dans un état cohérent
        store._userApiService.getUsersResource.reload();
      },
    }),
  })),
);
