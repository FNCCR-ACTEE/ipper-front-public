import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { DECLARATION_OP_ENFANT_VERIFICATION_STATUS } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import {
  formatDeclarant,
  getOpLabel,
  getSourceLabel,
  getVerificationStatutOption,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.utils';
import { AdminVerificationsPerimetreStore } from '@domains/admin/declarations-op-enfants/verifications-perimetre.store';
import {
  formatCollectivitesLabel,
  toEnfantViews,
} from './verification-perimetre-detail.utils';

export const VerificationPerimetreDetailStore = signalStore(
  withProps(() => ({
    _verificationsStore: inject(AdminVerificationsPerimetreStore),
  })),
  withComputed((store) => ({
    detail: store._verificationsStore.detail,
    isLoading: store._verificationsStore.isDetailLoading,
    hasError: computed(() => !!store._verificationsStore.detailError()),
    isVerifying: store._verificationsStore.verifierIsPending,
  })),
  withComputed((store) => ({
    opNom: computed(() => {
      const detail = store.detail();
      return detail ? getOpLabel(detail) : '';
    }),
    statut: computed(() => {
      const detail = store.detail();
      return detail ? getVerificationStatutOption(detail.verificationStatus) : null;
    }),
    isAVerifier: computed(
      () =>
        store.detail()?.verificationStatus ===
        DECLARATION_OP_ENFANT_VERIFICATION_STATUS.A_VERIFIER,
    ),
    declarant: computed(() => {
      const detail = store.detail();
      return detail ? formatDeclarant(detail) : '-';
    }),
    sourceLabel: computed(() => {
      const detail = store.detail();
      return detail ? getSourceLabel(detail.source) : '';
    }),
    enfants: computed(() => {
      const detail = store.detail();
      return detail ? toEnfantViews(detail.enfants, detail.enfantsActuels, 'ajoute') : [];
    }),
    enfantsActuels: computed(() => {
      const detail = store.detail();
      return detail ? toEnfantViews(detail.enfantsActuels, detail.enfants, 'retire') : [];
    }),
  })),
  withComputed((store) => ({
    nbAjoutes: computed(
      () => store.enfants().filter((enfant) => enfant.diff === 'ajoute').length,
    ),
    nbRetires: computed(
      () => store.enfantsActuels().filter((enfant) => enfant.diff === 'retire').length,
    ),
  })),
  withComputed((store) => ({
    nbAjoutesLabel: computed(() =>
      formatCollectivitesLabel(store.nbAjoutes(), 'ajoutée'),
    ),
    nbRetiresLabel: computed(() =>
      formatCollectivitesLabel(store.nbRetires(), 'retirée'),
    ),
  })),
);
