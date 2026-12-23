import { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withHooks, withProps } from '@ngrx/signals';
import { AdminVerificationsPerimetreStore } from '@domains/admin/declarations-op-enfants/verifications-perimetre.store';
import { DECLARATIONS_PERIMETRE_TABS } from '@features/declarations-perimetre/declarations-perimetre.model';
import { DeclarationsPerimetreTabsStore } from '@features/declarations-perimetre/declarations-perimetre-tabs.store';
import { VerificationPerimetreRow } from './verifications-perimetre.model';
import {
  getEmptyTableMessage,
  toStatutFilterOptions,
  verificationToRow,
} from './verifications-perimetre.utils';

export const VerificationsPerimetreStore = signalStore(
  withProps(() => ({
    _verificationsStore: inject(AdminVerificationsPerimetreStore),
    _tabsStore: inject(DeclarationsPerimetreTabsStore),
  })),
  withComputed((store) => ({
    rows: computed<VerificationPerimetreRow[]>(() =>
      store._verificationsStore.verifications().map(verificationToRow),
    ),
    isLoading: store._verificationsStore.isListLoading,
    hasError: computed(() => !!store._verificationsStore.listError()),
    total: store._verificationsStore.total,
    statusFilter: computed(
      () => store._verificationsStore.listParams().verificationStatus,
    ),
    orderDirection: computed(() => store._verificationsStore.listParams().orderDirection),
    pageIndex: computed(() => store._verificationsStore.listParams().page - 1),
    pageSize: computed(() => store._verificationsStore.listParams().pageSize),
    statutFilterOptions: computed(() =>
      toStatutFilterOptions(store._verificationsStore.counts()),
    ),
  })),
  withComputed((store) => ({
    dataTable: computed<ActeeDataTableDataConfiguration<VerificationPerimetreRow>[]>(() =>
      store.rows().map((row) => ({ id: row.id, data: row })),
    ),
    emptyTableMessage: computed(() =>
      getEmptyTableMessage(store.isLoading(), store.hasError()),
    ),
  })),
  withHooks({
    onInit(store) {
      store._tabsStore.setLastTab(DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS);
    },
  }),
);
