import { computed, inject } from '@angular/core';
import {
  httpMutation,
  withEntityResources,
  withMutations,
} from '@angular-architects/ngrx-toolkit';
import { signalStore, withComputed, withMethods, withProps } from '@ngrx/signals';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { ConsentementsApi } from './consentements.api';
import {
  CONSENTEMENT_COLLECTE_STATUS,
  ConsentementCollecteCreate,
  ConsentementCollecteResponse,
  DISTRIBUTOR,
  Distributor,
} from './consentements.models';

export const ConsentementsStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _consentementsApi: inject(ConsentementsApi),
    _authenticationStore: inject(AuthenticationStore),
    _opStore: inject(OpStore),
  })),
  withEntityResources((store) => store._consentementsApi.consentementResource),
  withComputed((store) => ({
    bandeau: computed(() => {
      const resource = store._consentementsApi.bandeauResource;
      return resource.hasValue() ? resource.value() : undefined;
    }),
    isBandeauLoading: computed(() => store._consentementsApi.bandeauResource.isLoading()),
    // TODO: renommer la propriété et étendre la règle au distributeur attendu lorsque l'ajout de consentement
    // d'un autre distributeur (ex: GRDF) sera mis en place
    hasActiveElectricityConsentement: computed(() =>
      store
        .entities()
        .some(
          (consentement) =>
            consentement.provider === DISTRIBUTOR.ENEDIS &&
            consentement.status === CONSENTEMENT_COLLECTE_STATUS.ACTIVE,
        ),
    ),
    hasConsentPermissions: computed(() =>
      store._authenticationStore.hasPermissions(
        PERMISSION_MODULE.GESTION_MANDATS,
        PERMISSION_ACTION.READ,
        store._opStore.selectedOpId(),
      ),
    ),
  })),
  withComputed((store) => ({
    canGiveElectricityConsentement: computed(
      () =>
        !store.isLoading() &&
        store.hasConsentPermissions() &&
        !store.hasActiveElectricityConsentement(),
    ),
  })),
  withMethods((store) => ({
    reload: (): void => {
      store._consentementsApi.consentementResource.reload();
    },
    reloadBandeau: (): void => {
      store._consentementsApi.bandeauResource.reload();
    },
  })),
  withMutations((store) => ({
    collecte: httpMutation<
      { distributor: Distributor; consentement: ConsentementCollecteCreate },
      ConsentementCollecteResponse
    >({
      request: (payload) => store._consentementsApi.collecte(payload),
      onSuccess: () => {
        store._consentementsApi.consentementResource.reload();
        store._consentementsApi.bandeauResource.reload();
      },
    }),
  })),
);
