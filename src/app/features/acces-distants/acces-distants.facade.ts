import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { AccesDistantsStore } from '@domains/acces-distants/acces-distants.store';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { canManageRemoteAccess } from '@domains/team-management/team-management.utils';
import { SwaggerAccessService } from '@core/services/swagger-access.service';
import { injectModal } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { SortDirection } from '@shared/types/filter-sort.types';
import {
  accesDistantsTeamRoot,
  isAccesDistantsListUrl,
} from './acces-distants-navigation';
import { AccesDistantsListStore } from './acces-distants.store';
import { CreatedKeyNotice, OpApiKeyRow } from './acces-distants.model';
import { MAX_ACTIVE_OP_API_KEYS } from './acces-distants.utils';
import { AccesDistantsRevokeModalComponent } from './ui/acces-distants-revoke-modal/acces-distants-revoke-modal.component';

@Injectable()
export class AccesDistantsFacade {
  private readonly _store = inject(AccesDistantsListStore);
  private readonly _domain = inject(AccesDistantsStore);
  private readonly _auth = inject(AuthenticationStore);
  private readonly _opStore = inject(OpStore);
  private readonly _router = inject(Router);
  private readonly _navigation = inject(NavigationService);
  private readonly _createdNotice = signal<CreatedKeyNotice | null>(null);
  private readonly _swagger = inject(SwaggerAccessService);
  private readonly _modal = injectModal();
  private readonly _notification = inject(NotificationService);

  readonly partnerDocsUrl = this._swagger.partnerDocsUrl;
  readonly isAdmin = computed(() =>
    canManageRemoteAccess(this._auth.userPermissions(), this._opStore.selectedOpId()),
  );
  readonly activeCount = this._store.activeCount;
  readonly createdNotice = this._createdNotice.asReadonly();
  readonly creationBlocked = computed(() => this.activeCount() >= MAX_ACTIVE_OP_API_KEYS);
  readonly rows = this._store.rows;
  readonly dataTable = this._store.dataTable;
  readonly sortValue = this._store.sortValue;
  readonly sortTogglesActive = this._store.sortTogglesActive;
  readonly isLoading = this._store.isLoading;
  readonly error = this._store.error;

  constructor() {
    effect(() => {
      const onList = isAccesDistantsListUrl(this._navigation.currentUrl());
      const notice = this._store.createdNotice();
      if (!onList) {
        this._createdNotice.set(null);
        return;
      }
      if (notice) {
        this._createdNotice.set(notice);
        this._store.dismissCreatedKey();
      }
    });
  }

  dismissCreatedKey(): void {
    this._createdNotice.set(null);
    this._store.dismissCreatedKey();
  }

  setSimpleSorting(condition: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    if (!condition.active) {
      return;
    }
    this._store.setSimpleSorting({
      active: condition.active,
      direction: condition.direction === 'asc' ? SortDirection.ASC : SortDirection.DESC,
    });
  }

  openKey(id: string): void {
    void this._router.navigateByUrl(`${this._teamRoot()}/acces-distants/${id}`);
  }

  createKey(): void {
    if (this.creationBlocked()) {
      return;
    }
    void this._router.navigateByUrl(`${this._teamRoot()}/acces-distants/nouvelle`);
  }

  renewKey(key: OpApiKeyRow): void {
    if (!key.canRenew || this.creationBlocked()) {
      return;
    }
    void this._router.navigateByUrl(
      `${this._teamRoot()}/acces-distants/${key.id}/renouveler`,
    );
  }

  openPartnerDocs(): void {
    this._swagger.openPartnerApiDocs();
  }

  private _teamRoot(): string {
    return accesDistantsTeamRoot(this._router.url);
  }

  async confirmRevoke(id: string): Promise<'success' | 'error'> {
    try {
      const result = await this._domain.revoke(id);
      return result.status === 'success' ? 'success' : 'error';
    } catch {
      return 'error';
    }
  }

  async revokeKey(key: OpApiKeyRow): Promise<void> {
    if (!key.canRevoke) {
      return;
    }
    const confirmed = await this._modal.open<boolean>({
      type: 'open',
      component: AccesDistantsRevokeModalComponent,
      title: 'Révoquer l’accès à cette clé ?',
      closeIconOnly: true,
      data: { id: key.id, name: key.name },
    });
    if (!confirmed) {
      return;
    }

    this._notification.success({
      label: 'Accès révoqué avec succès.',
      description: `L’accès à la clé ${key.name} a bien été révoqué.`,
    });
    if (!isAccesDistantsListUrl(this._router.url)) {
      void this._router.navigateByUrl(`${this._teamRoot()}/acces-distants`);
    }
  }
}
