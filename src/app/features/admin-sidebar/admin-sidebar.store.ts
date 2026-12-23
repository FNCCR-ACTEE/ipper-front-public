import { computed, inject } from '@angular/core';
import { withStorageSync } from '@angular-architects/ngrx-toolkit';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { AdminDeclarationsOpEnfantsApiService } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.api';
import { verificationPerimetreEvents } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.events';
import { demandeAccesMutationEvents } from '@domains/admin/demandes-acces/demandes-acces.events';
import { UNKNOWN_PENDING_COUNTS } from '@domains/admin/demandes-acces/demandes-acces.models';
import { AdminDemandesAjoutApiService } from '@domains/admin/demandes-ajout/demandes-ajout.api';
import { demandeAjoutMutationEvents } from '@domains/admin/demandes-ajout/demandes-ajout.events';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import { withResource } from '@shared/tools/signal-store-features';

const initialAdminSidebarState = {
  minimized: false,
};

export const AdminSidebarStore = signalStore(
  { providedIn: 'root' },
  withState(initialAdminSidebarState),
  withStorageSync({
    key: 'ipper.admin-sidebar',
    select: ({ minimized }) => ({ minimized }),
  }),
  withResource(() => inject(AdminDemandesAjoutApiService).createPendingCountsResource(), {
    name: 'demandesPendingCounts',
  }),
  withResource(
    () =>
      inject(AdminDeclarationsOpEnfantsApiService).createVerificationsCountsResource(),
    { name: 'verificationsCounts' },
  ),
  withComputed((store) => ({
    demandesPendingCountByType: computed(
      () => store.demandesPendingCountsValue() ?? UNKNOWN_PENDING_COUNTS,
    ),
    verificationsAVerifierTotal: computed(
      () => store.verificationsCountsValue()?.aVerifier ?? 0,
    ),
  })),
  withComputed((store) => ({
    demandesPendingTotal: computed(() => {
      const { public: publicCount, private: privateCount } =
        store.demandesPendingCountByType();
      return (publicCount ?? 0) + (privateCount ?? 0);
    }),
  })),
  withMethods((store) => ({
    toggle: () => patchState(store, { minimized: !store.minimized() }),
  })),
  withEvents((store) => [
    on([...demandeAccesMutationEvents, ...demandeAjoutMutationEvents], () =>
      store.demandesPendingCountsReload(),
    ),
    on(verificationPerimetreEvents.verified, () => store.verificationsCountsReload()),
  ]),
);
