import { computed, inject } from '@angular/core';
import { ConsentementsStore } from '@domains/consentements/consentements.store';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { resolveBandeauVariante } from './bandeau-consentement-variante.utils';

export const BandeauConsentementStore = signalStore(
  withProps(() => ({
    _consentementsStore: inject(ConsentementsStore),
  })),
  withComputed((store) => ({
    bandeau: store._consentementsStore.bandeau,
    isLoading: store._consentementsStore.isBandeauLoading,
    variante: computed(() => resolveBandeauVariante(store._consentementsStore.bandeau())),
  })),
);
