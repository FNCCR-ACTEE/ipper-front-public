import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { LoaderComponent } from '@shared/components/loader/loader.component';
import {
  ContextMenuDirective,
  MenuAction,
} from '@shared/directives/context-menu.directive';
import {
  ACCES_DISTANTS_COLUMNS,
  ACCES_DISTANTS_SORTABLE_COLUMNS,
  OpApiKeyRow,
} from '../../acces-distants.model';
import { AccesDistantsFacade } from '../../acces-distants.facade';
import { ACTIVE_KEY_LIMIT_MESSAGE } from '../../acces-distants.utils';

const COLUMNS: ActeeDataTableHeaderConfiguration[] = [
  { title: ACCES_DISTANTS_COLUMNS.key, width: '15.625rem' },
  { title: ACCES_DISTANTS_COLUMNS.data, width: '11.875rem' },
  { title: ACCES_DISTANTS_COLUMNS.createdAt, width: '12.125rem' },
  { title: ACCES_DISTANTS_COLUMNS.expiresAt, width: '8.125rem' },
  { title: ACCES_DISTANTS_COLUMNS.lastUsed, width: '8.125rem' },
  { title: ACCES_DISTANTS_COLUMNS.status, width: '6.25rem' },
  { title: ACCES_DISTANTS_COLUMNS.actions },
];

const SORTABLE = new Set<string>(ACCES_DISTANTS_SORTABLE_COLUMNS);

const STATUS_COLOR: Record<OpApiKeyRow['status'], string> = {
  active: 'var(--signal-success-85)',
  expired: 'var(--signal-error-85)',
  revoked: 'var(--surface-background-mid)',
};

@Component({
  selector: 'ipper-acces-distants-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActeeDataTableComponent,
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    InfoboxComponent,
    LinkComponent,
    LoaderComponent,
    NgOptimizedImage,
    ContextMenuDirective,
  ],
  templateUrl: './acces-distants-list.component.html',
  styleUrl: './acces-distants-list.component.less',
})
export class AccesDistantsListComponent {
  private readonly _facade = inject(AccesDistantsFacade);

  protected readonly partnerDocsUrl = this._facade.partnerDocsUrl;
  protected readonly dataTable = this._facade.dataTable;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortTogglesActive = this._facade.sortTogglesActive;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly error = this._facade.error;
  protected readonly creationBlocked = this._facade.creationBlocked;
  protected readonly createdNotice = this._facade.createdNotice;
  protected readonly limitMessage = ACTIVE_KEY_LIMIT_MESSAGE;
  protected readonly columns = COLUMNS;
  protected badgeColor(status: OpApiKeyRow['status']): string {
    return STATUS_COLOR[status];
  }

  protected isSortable(title: string): boolean {
    return SORTABLE.has(title);
  }

  protected ariaSort(
    title: string,
    sortValue: { active: string | null; direction: 'asc' | 'desc' },
  ): 'ascending' | 'descending' | 'none' | null {
    if (!this.isSortable(title)) {
      return null;
    }
    if (sortValue.active !== title) {
      return 'none';
    }
    return sortValue.direction === 'asc' ? 'ascending' : 'descending';
  }

  protected onSort(sortValue: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    this._facade.setSimpleSorting(sortValue);
  }

  protected open(id: string | number): void {
    this._facade.openKey(String(id));
  }

  protected createKey(): void {
    this._facade.createKey();
  }

  protected rowMenu(key: OpApiKeyRow): MenuAction[] {
    const actions: MenuAction[] = [];
    if (key.canRenew) {
      actions.push({
        label: 'Renouveler',
        disabled: this.creationBlocked(),
        action: () => this.renew(key),
      });
    }
    if (key.canRevoke) {
      actions.push({
        label: 'Révoquer',
        danger: true,
        action: () => this.revoke(key),
      });
    }
    return actions;
  }

  protected renew(key: OpApiKeyRow): void {
    this._facade.renewKey(key);
  }

  protected revoke(key: OpApiKeyRow): void {
    void this._facade.revokeKey(key);
  }

  protected dismissCreatedKey(): void {
    this._facade.dismissCreatedKey();
  }
}
