import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withHooks, withProps } from '@ngrx/signals';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { AdminDeclarationsOpEnfantsStore } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.store';
import {
  DECLARATION_OP_ENFANT_MOTIF_LABELS,
  LigneIgnoree,
  LigneRetenue,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { SirenLookupService } from '@domains/op/siren-lookup.service';
import { DECLARATIONS_PERIMETRE_TABS } from '@features/declarations-perimetre/declarations-perimetre.model';
import { DeclarationsPerimetreTabsStore } from '@features/declarations-perimetre/declarations-perimetre-tabs.store';

export type LigneIgnoreeRow = LigneIgnoree & { motifLabel: string };

export const AdminImportHorsPlateformeStore = signalStore(
  withProps(() => ({
    _declarationsStore: inject(AdminDeclarationsOpEnfantsStore),
    _sirenLookup: inject(SirenLookupService),
    _tabsStore: inject(DeclarationsPerimetreTabsStore),
  })),

  withComputed((store) => ({
    isImporting: store._declarationsStore.importHorsPlateformeIsPending,
    declaration: computed(
      () => store._declarationsStore.lastImport()?.declaration ?? null,
    ),
    controle: computed(() => store._declarationsStore.lastImport()?.controle ?? null),
  })),

  withComputed((store) => {
    const organisme = store._sirenLookup.getOrganisme(() => store.declaration()?.opId);
    return {
      opLabel: computed(() => organisme()?.nom ?? store.declaration()?.opId ?? ''),
      lignesRetenuesRows: computed<ActeeDataTableDataConfiguration<LigneRetenue>[]>(() =>
        (store.controle()?.lignesRetenues ?? []).map((ligne) => ({
          id: ligne.siren,
          data: ligne,
        })),
      ),
      lignesIgnoreesRows: computed<ActeeDataTableDataConfiguration<LigneIgnoreeRow>[]>(
        () =>
          (store.controle()?.lignesIgnorees ?? []).map((ligne, index) => ({
            id: `${index}-${ligne.valeur}`,
            data: {
              ...ligne,
              motifLabel: DECLARATION_OP_ENFANT_MOTIF_LABELS[ligne.motif] ?? ligne.motif,
            },
          })),
      ),
      doublons: computed(() => store.controle()?.doublons ?? []),
    };
  }),

  withHooks({
    onInit(store) {
      store._tabsStore.setLastTab(DECLARATIONS_PERIMETRE_TABS.IMPORT);
    },
  }),
);
