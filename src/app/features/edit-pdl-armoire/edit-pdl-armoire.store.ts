import { computed, inject } from '@angular/core';
import {
  isArmoireCleared,
  toArmoirePayload,
} from '@domains/pdls/form/armoire-form.utils';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { signalStore, withComputed, withProps } from '@ngrx/signals';

export const EditPdlArmoireStore = signalStore(
  withProps(() => ({
    _pdlsStore: inject(PdlsStore),
    _formService: inject(PdlSignalFormService),
  })),
  withComputed((store) => ({
    pdl: store._pdlsStore.selectedPdl,
    typeEnergieInfo: store._formService.typeEnergieInfo,
    pdlName: computed(() => store._formService.model().customIdentifier.trim()),
    pdlIdentifier: computed(() => store._formService.model().pdlIdentifier),
    armoirePayload: computed(() => toArmoirePayload(store._formService.model().armoire)),
    isArmoireCleared: computed(() =>
      isArmoireCleared(
        store._pdlsStore.selectedPdl()?.armoire ?? null,
        store._formService.model().armoire,
      ),
    ),
  })),
  withComputed((store) => ({
    canSave: computed(
      () => store._formService.form.armoire().valid() && !store.isArmoireCleared(),
    ),
  })),
);
