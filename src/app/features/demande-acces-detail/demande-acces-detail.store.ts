import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { computed, inject, resource } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { ApiBaseService } from '@core/services/api-base.service';
import { AdminDemandesAccesApiService } from '@domains/admin/demandes-acces/demandes-acces.api';
import {
  demandeAccesEvents,
  demandeAccesListEvents,
} from '@domains/admin/demandes-acces/demandes-acces.events';
import {
  DEMANDE_ACCES_STATUT,
  DemandeAcces,
} from '@domains/admin/demandes-acces/demandes-acces.models';
import { UtilisateurStore } from '@domains/admin/utilisateurs/utilisateur.store';
import {
  getUserFullName,
  toOrganisationInfo,
  toUserGeneralInfo,
} from '@domains/admin/utilisateurs/utilisateurs.utils';
import { isGlobalRole, UserRole } from '@domains/authentication/authentication.models';
import { toRoleOption } from '@domains/team-management/team-management.utils';
import { UserPermissionsStore } from '@domains/user-permissions/user-permissions.store';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import {
  OrganisationInfo,
  UserGeneralInfo,
  UserRoleOption,
} from '@shared/models/user-details.model';
import {
  DemandeDecisionResult,
  DemandeRattachementView,
  DemandeTraiteeView,
} from './demande-acces-detail.model';
import {
  getDefaultDemandeRole,
  isDemandeAlreadyProcessedOrUndefined,
  ProcessedDemandeAcces,
  sortByDateTraitementDesc,
  toDemandeRattachementView,
  toDemandeTraiteeView,
} from './demande-acces-detail.utils';

interface DemandeAccesDetailState {
  userId: string | undefined;
  selectedRoleByDemandeId: Record<string, UserRole>;
}

const initialState: DemandeAccesDetailState = {
  userId: undefined,
  selectedRoleByDemandeId: {},
};

export const DemandeAccesDetailStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _utilisateurStore: inject(UtilisateurStore),
    _userPermissionsStore: inject(UserPermissionsStore),
    _demandesAccesApi: inject(AdminDemandesAccesApiService),
    _dispatcher: inject(Dispatcher),
  })),
  withProps((store) => ({
    _userResource: resource({
      params: () => store.userId(),
      loader: ({ params }) => store._utilisateurStore.getUser(params),
    }),
    _organisationResource: resource({
      params: () => store.userId(),
      loader: ({ params }) => store._utilisateurStore.getUserOrganisation(params),
    }),
    _demandesResource: store._demandesAccesApi.createUserDemandesResource(() =>
      store.userId(),
    ),
  })),
  withComputed((store) => ({
    _demandes: computed(() =>
      store._demandesResource.hasValue() ? store._demandesResource.value() : [],
    ),
  })),
  withComputed((store) => ({
    isLoading: computed(
      () =>
        store._userResource.isLoading() ||
        store._organisationResource.isLoading() ||
        store._demandesResource.status() === 'loading',
    ),
    hasError: computed(
      () =>
        !!store._userResource.error() ||
        !!store._organisationResource.error() ||
        !!store._demandesResource.error(),
    ),
    pendingDemandesAcces: computed(() =>
      store
        ._demandes()
        .filter((demande) => demande.statut === DEMANDE_ACCES_STATUT.PENDING),
    ),
    acceptedDemandesAcces: computed(() =>
      store
        ._demandes()
        .filter(
          (demande): demande is ProcessedDemandeAcces =>
            demande.statut === DEMANDE_ACCES_STATUT.ACCEPTED,
        ),
    ),
    refusedDemandesAcces: computed(() =>
      store
        ._demandes()
        .filter(
          (demande): demande is ProcessedDemandeAcces =>
            demande.statut === DEMANDE_ACCES_STATUT.REFUSED,
        ),
    ),
    fullName: computed(() => {
      const user = store._userResource.hasValue()
        ? store._userResource.value()
        : undefined;
      return user ? getUserFullName(user) : '';
    }),
    generalInfo: computed((): UserGeneralInfo | null => {
      const user = store._userResource.hasValue()
        ? store._userResource.value()
        : undefined;
      return user ? toUserGeneralInfo(user) : null;
    }),
    organisationInfo: computed((): OrganisationInfo | null => {
      const organisation = store._organisationResource.hasValue()
        ? store._organisationResource.value()
        : undefined;
      return organisation ? toOrganisationInfo(organisation) : null;
    }),
    roleOptions: computed((): UserRoleOption[] =>
      store._userPermissionsStore
        .getRoles()
        .filter((role) => !isGlobalRole(role))
        .map((role) => toRoleOption(role)),
    ),
  })),
  withComputed((store) => ({
    pendingDemandes: computed((): DemandeRattachementView[] => {
      const matrix = store._userPermissionsStore.matrix();
      const selectedRoles = store.selectedRoleByDemandeId();
      return store
        .pendingDemandesAcces()
        .map((demande) =>
          toDemandeRattachementView(
            demande,
            selectedRoles[demande.id] ?? getDefaultDemandeRole(demande),
            matrix,
          ),
        );
    }),
    acceptedDemandes: computed((): DemandeTraiteeView[] => {
      const matrix = store._userPermissionsStore.matrix();
      return sortByDateTraitementDesc(store.acceptedDemandesAcces()).map((demande) =>
        toDemandeTraiteeView(demande, matrix),
      );
    }),
    refusedDemandes: computed((): DemandeTraiteeView[] => {
      const matrix = store._userPermissionsStore.matrix();
      return sortByDateTraitementDesc(store.refusedDemandesAcces()).map((demande) =>
        toDemandeTraiteeView(demande, matrix),
      );
    }),
  })),
  withComputed((store) => ({
    pendingCount: computed(() => store.pendingDemandes().length),
    acceptedCount: computed(() => store.acceptedDemandesAcces().length),
    refusedCount: computed(() => store.refusedDemandesAcces().length),
  })),
  withMutations((store) => ({
    _accept: httpMutation<{ demandeId: string; role: UserRole }, void>({
      request: ({ demandeId, role }) =>
        store._demandesAccesApi.acceptDemandeAcces(demandeId, role),
      onSuccess: () => store._dispatcher.dispatch(demandeAccesEvents.accepted()),
      onError: () => store._dispatcher.dispatch(demandeAccesEvents.failed()),
    }),
    _refuse: httpMutation<{ demandeId: string; refusalReason: string }, void>({
      request: ({ demandeId, refusalReason }) =>
        store._demandesAccesApi.refuseDemandeAcces(demandeId, refusalReason),
      onSuccess: () => store._dispatcher.dispatch(demandeAccesEvents.refused()),
      onError: () => store._dispatcher.dispatch(demandeAccesEvents.failed()),
    }),
  })),
  withMethods((store) => ({
    _findDemande: (demandeId: string): DemandeAcces | undefined =>
      store._demandes().find((current) => current.id === demandeId),
    _updateDemande: (demandeId: string, patch: Partial<DemandeAcces>): void => {
      store._demandesResource.value.update((demandes) =>
        demandes.map((current) =>
          current.id === demandeId ? { ...current, ...patch } : current,
        ),
      );
    },
  })),
  withMethods((store) => ({
    setUserId: (userId: string): void => {
      patchState(store, { userId, selectedRoleByDemandeId: {} });
    },
    selectRole: (demandeId: string, role: UserRole): void => {
      patchState(store, {
        selectedRoleByDemandeId: {
          ...store.selectedRoleByDemandeId(),
          [demandeId]: role,
        },
      });
    },
    acceptDemande: async (demandeId: string): Promise<DemandeDecisionResult> => {
      const demande = store._findDemande(demandeId);
      if (isDemandeAlreadyProcessedOrUndefined(demande)) {
        return 'ignored';
      }

      const role =
        store.selectedRoleByDemandeId()[demandeId] ?? getDefaultDemandeRole(demande);
      store._updateDemande(demandeId, { statut: DEMANDE_ACCES_STATUT.ACCEPTED, role });

      const result = await store._accept({ demandeId, role });
      if (result.status === 'success') {
        return 'success';
      }
      return result.status === 'error' && ApiBaseService.isHttpError(result.error, 409)
        ? 'conflict'
        : 'error';
    },
    refuseDemande: async (
      demandeId: string,
      motif: string,
    ): Promise<DemandeDecisionResult> => {
      if (isDemandeAlreadyProcessedOrUndefined(store._findDemande(demandeId))) {
        return 'ignored';
      }

      store._updateDemande(demandeId, {
        statut: DEMANDE_ACCES_STATUT.REFUSED,
        motifRefus: motif,
      });

      const result = await store._refuse({ demandeId, refusalReason: motif });
      return result.status === 'success' ? 'success' : 'error';
    },
  })),
  withEvents((store) => [
    on(demandeAccesListEvents, () => store._demandesResource.reload()),
  ]),
);
