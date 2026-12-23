import { computed, inject } from '@angular/core';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { signalStore, withComputed } from '@ngrx/signals';

export const DeletePdlStore = signalStore(
  withComputed(
    (
      _,
      pdlStore = inject(PdlsStore),
      consommationStore = inject(PdlConsommationStore),
      livraisonStore = inject(PdlLivraisonsStore),
    ) => ({
      selectedPdlId: pdlStore.selectedPdlId,
      isDeletePending: pdlStore.deleteIsPending,
      pdlName: computed(() => pdlStore.selectedPdl()?.pdlIdentifier),
      sites: computed(() => pdlStore.selectedPdl()?.distribution.items ?? []),
      isMultiSite: computed(
        () => (pdlStore.selectedPdl()?.distribution.items.length ?? 0) > 1,
      ),
      dataCount: computed(() => {
        const total = pdlStore.isLivraisonHistory()
          ? livraisonStore.livraisonsValue()?.total
          : consommationStore.consommationsValue()?.total;
        return total ?? 0;
      }),
    }),
  ),
);
