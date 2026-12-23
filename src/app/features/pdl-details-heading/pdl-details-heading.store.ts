import { computed, inject } from '@angular/core';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import {
  getPdlTypeEnergieInfo,
  hasConnectedDistributor,
  isEclairagePublic,
  isOrphanPdl,
} from '@domains/pdls/pdls.utils';
import { signalStore, withComputed, withProps } from '@ngrx/signals';

export const PdlDetailsHeadingStore = signalStore(
  withProps(() => ({
    _pdlStore: inject(PdlsStore),
    _opStore: inject(OpStore),
    _authStore: inject(AuthenticationStore),
  })),
  withComputed((store) => ({
    selectedPdl: computed(() => {
      const selectedPdlId = store._pdlStore.selectedPdlId();
      const pdlsMap = store._pdlStore.pdlListEntityMap();
      if (selectedPdlId) {
        return pdlsMap[selectedPdlId];
      }
      return null;
    }),
  })),
  withComputed((store) => ({
    canDelete: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.DELETE,
        store._opStore.selectedOpId(),
      ),
    ),
    isConnectedDistributor: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl ? hasConnectedDistributor(selectedPdl) : false;
    }),
    selectedPdlEnergyInfo: computed(() => {
      const selectedPdl = store.selectedPdl();
      const energyList = store._pdlStore.typeEnergieEntities();
      if (selectedPdl) {
        return getPdlTypeEnergieInfo(selectedPdl, energyList);
      }
      return null;
    }),
    selectedPdlName: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl?.pdlIdentifier;
    }),
    selectedPdlSiteNameList: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl?.distribution.items.map((distribution) => distribution.siteName);
    }),
    isOrphan: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl ? isOrphanPdl(selectedPdl) : false;
    }),
    isEclairagePublic: computed(() => {
      const selectedPdl = store.selectedPdl();
      return selectedPdl ? isEclairagePublic(selectedPdl) : false;
    }),
    armoireName: computed(() => store.selectedPdl()?.armoire?.nom ?? null),
  })),
  withComputed((store) => ({
    selectedPdlCaption: computed(() => {
      const energyLabel = store.selectedPdlEnergyInfo()?.label;
      const customIdentifier = store.selectedPdl()?.customIdentifier?.trim();
      return [energyLabel, customIdentifier].filter(Boolean).join(' • ');
    }),
  })),
);
