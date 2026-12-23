import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { AdminDeclarationsOpEnfantsApiService } from './declarations-op-enfants.api';
import { verificationPerimetreEvents } from './declarations-op-enfants.events';
import {
  DECLARATION_OP_ENFANT_VERIFICATION_STATUS,
  DEFAULT_ORDER_DIRECTION,
  DeclarationOpEnfantVerificationStatus,
  EMPTY_VERIFICATION_COUNTS,
  OrderDirection,
  VERIFICATIONS_PAGE_SIZE,
  VerificationPerimetreDetail,
  VerificationsPerimetreListParams,
} from './declarations-op-enfants.models';

interface AdminVerificationsPerimetreState {
  listParams: VerificationsPerimetreListParams;
  selectedDeclarationId: string | undefined;
}

const initialState: AdminVerificationsPerimetreState = {
  listParams: {
    verificationStatus: DECLARATION_OP_ENFANT_VERIFICATION_STATUS.A_VERIFIER,
    orderDirection: DEFAULT_ORDER_DIRECTION,
    page: 1,
    pageSize: VERIFICATIONS_PAGE_SIZE,
  },
  selectedDeclarationId: undefined,
};

export const AdminVerificationsPerimetreStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _api: inject(AdminDeclarationsOpEnfantsApiService),
    _dispatcher: inject(Dispatcher),
  })),
  withProps((store) => ({
    _listResource: store._api.createVerificationsResource(() => store.listParams()),
    _detailResource: store._api.createVerificationDetailResource(() =>
      store.selectedDeclarationId(),
    ),
  })),
  withComputed((store) => ({
    _list: computed(() =>
      store._listResource.hasValue() ? store._listResource.value() : undefined,
    ),
    isListLoading: computed(() => store._listResource.isLoading()),
    listError: computed(() => store._listResource.error()),
    detail: computed(() =>
      store._detailResource.hasValue() ? store._detailResource.value() : null,
    ),
    isDetailLoading: computed(() => store._detailResource.isLoading()),
    detailError: computed(() => store._detailResource.error()),
  })),
  withComputed((store) => ({
    verifications: computed(() => store._list()?.items ?? []),
    total: computed(() => store._list()?.total ?? 0),
    counts: computed(() => store._list()?.counts ?? EMPTY_VERIFICATION_COUNTS),
  })),
  withMutations((store) => ({
    verifier: httpMutation<string, VerificationPerimetreDetail>({
      request: (declarationId) => store._api.verifierDeclaration(declarationId),
      onSuccess: (detail, declarationId) => {
        if (store.selectedDeclarationId() === declarationId) {
          store._detailResource.value.set(detail);
        }
        store._listResource.reload();
        store._dispatcher.dispatch(verificationPerimetreEvents.verified(declarationId));
      },
    }),
  })),
  withMethods((store) => ({
    setStatusFilter(
      verificationStatus: DeclarationOpEnfantVerificationStatus | null,
    ): void {
      patchState(store, {
        listParams: { ...store.listParams(), verificationStatus, page: 1 },
      });
    },
    setOrderDirection(orderDirection: OrderDirection): void {
      patchState(store, {
        listParams: { ...store.listParams(), orderDirection, page: 1 },
      });
    },
    setPage(page: number): void {
      patchState(store, { listParams: { ...store.listParams(), page } });
    },
    selectDeclaration(declarationId: string | undefined): void {
      patchState(store, { selectedDeclarationId: declarationId });
    },
  })),
);
