import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withMethods,
  withProps,
  withState,
  withComputed,
} from '@ngrx/signals';
import { PdlPayload, PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { TYPE_DISTRIBUTION } from '@domains/pdls/models/pdl-type-distribution.model';
import { PdlVerificationResult } from '@domains/pdls/models/pdl-verification.model';

interface CreatePdlState {
  isSuccess: boolean;
  lastCreatedPdlId: string | null;
  currentStep: number;
  isRattachementChoiceShown: boolean;
  checkingPdlIdentifier: boolean;
  isFromSite: boolean;
  verifiedPdlIdentifier: string | null;
  pdlVerificationResult: PdlVerificationResult | null;
}

const initialCreatePdlState: CreatePdlState = {
  isSuccess: false,
  lastCreatedPdlId: null,
  currentStep: 1,
  isRattachementChoiceShown: false,
  checkingPdlIdentifier: false,
  isFromSite: false,
  verifiedPdlIdentifier: null,
  pdlVerificationResult: null,
};

export const CreatePdlStore = signalStore(
  withProps(() => ({
    _pdlsStore: inject(PdlsStore),
  })),

  withState(initialCreatePdlState),
  withMethods((store) => ({
    createPdl: async (data: PdlPayload): Promise<{ status: 'success' | 'error' }> => {
      try {
        const result = await store._pdlsStore.create(data);
        if (result.status === 'success') {
          patchState(store, {
            isSuccess: true,
            lastCreatedPdlId: result.value.id ?? null,
          });
          return Promise.resolve({ status: 'success' });
        }
        patchState(store, { isSuccess: false, lastCreatedPdlId: null });
        return Promise.reject({ status: 'error' });
      } catch {
        patchState(store, { isSuccess: false, lastCreatedPdlId: null });
        return Promise.reject({ status: 'error' });
      }
    },
    showCheckingPdlIdentifier: () => {
      patchState(store, { checkingPdlIdentifier: true });
    },
    hideCheckingPdlIdentifier: () => {
      patchState(store, { checkingPdlIdentifier: false });
    },
    setIsFromSite(isFromSite: boolean): void {
      patchState(store, { isFromSite: isFromSite });
    },
    setVerifiedPdlIdentifier(value: string, result: PdlVerificationResult): void {
      patchState(store, {
        verifiedPdlIdentifier: value,
        pdlVerificationResult: result,
      });
    },
    clearVerifiedPdlIdentifier(): void {
      patchState(store, {
        verifiedPdlIdentifier: null,
        pdlVerificationResult: null,
      });
    },
  })),
  withComputed((store) => ({
    pdlListIsLoading: computed<boolean>(() => store._pdlsStore.pdlListIsLoading()),
    pdlListEntities: computed<PointDeLivraison[]>(() =>
      store._pdlsStore.pdlListEntities(),
    ),
    typeEnergiesValue: computed<TypeEnergie[]>(
      () => store._pdlsStore.typeEnergiesValue() ?? [],
    ),
    categoriesReseauDistribution: computed<TypeEnergie[]>(() =>
      store._pdlsStore
        .typeEnergieEntities()
        .filter(
          (typeEnergie) =>
            typeEnergie.typeReseau === TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
        ),
    ),
    pdlIdentifierVerified: computed<boolean>(() => {
      const result = store.pdlVerificationResult();
      return result !== null && result.exists;
    }),
    pdlIdentifierNotFound: computed<boolean>(() => {
      const result = store.pdlVerificationResult();
      return result !== null && !result.exists;
    }),
  })),
  withMethods((store) => ({
    setCurrentStep(step: number): void {
      patchState(store, { currentStep: step });
    },
    showRattachementChoice(): void {
      patchState(store, { isRattachementChoiceShown: true });
    },
    hideRattachementChoice(): void {
      patchState(store, { isRattachementChoiceShown: false });
    },
    goToStep(step: number): void {
      if (store._pdlsStore.createIsPending()) return;
      if (step >= 1 && step < store.currentStep()) {
        patchState(store, { currentStep: step, isRattachementChoiceShown: false });
      }
    },
    resetPdlCreation(): void {
      patchState(store, {
        isSuccess: false,
        currentStep: 1,
        isRattachementChoiceShown: false,
        checkingPdlIdentifier: false,
        lastCreatedPdlId: null,
        isFromSite: false,
        verifiedPdlIdentifier: null,
        pdlVerificationResult: null,
      });
    },
  })),
);
