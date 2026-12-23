import { inject, Injectable } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import {
  DeclarationOpEnfantVerificationStatus,
  OrderDirection,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { AdminVerificationsPerimetreStore } from '@domains/admin/declarations-op-enfants/verifications-perimetre.store';
import { AdminRoutes } from '@features/admin-sidebar/admin-sidebar.facade';
import { DECLARATIONS_PERIMETRE_TABS } from '@features/declarations-perimetre/declarations-perimetre.model';
import { VerificationsPerimetreStore } from './verifications-perimetre.store';

@Injectable()
export class VerificationsPerimetreFacade {
  private readonly _store = inject(VerificationsPerimetreStore);
  private readonly _verificationsStore = inject(AdminVerificationsPerimetreStore);
  private readonly _navigation = inject(NavigationService);

  public readonly dataTable = this._store.dataTable;
  public readonly isLoading = this._store.isLoading;
  public readonly emptyTableMessage = this._store.emptyTableMessage;
  public readonly total = this._store.total;
  public readonly statusFilter = this._store.statusFilter;
  public readonly statutFilterOptions = this._store.statutFilterOptions;
  public readonly orderDirection = this._store.orderDirection;
  public readonly pageIndex = this._store.pageIndex;
  public readonly pageSize = this._store.pageSize;

  public setStatusFilter(status: DeclarationOpEnfantVerificationStatus | null): void {
    this._verificationsStore.setStatusFilter(status);
  }

  public setOrderDirection(direction: OrderDirection): void {
    this._verificationsStore.setOrderDirection(direction);
  }

  public setPage(pageIndex: number): void {
    this._verificationsStore.setPage(pageIndex + 1);
  }

  public openDetail(declarationId: string): void {
    this._navigation.navigateAdmin([
      AdminRoutes.DECLARATIONS_PERIMETRE,
      DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS,
      declarationId,
    ]);
  }
}
