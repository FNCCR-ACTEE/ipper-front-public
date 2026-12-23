import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { API_KEY_STATUS } from '@domains/admin/cles-api/cles-api.models';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  ContextMenuDirective,
  MenuAction,
} from '@shared/directives/context-menu.directive';
import { ClesApiFacade } from '../../cles-api.facade';
import { CLES_API_LIST } from '../../cles-api-list';
import {
  ApiKeyRow,
  CLES_API_COLLECTIVITES_SORTABLE_COLUMNS,
  CLES_API_COLUMNS,
  CLES_API_SORTABLE_COLUMNS,
} from '../../cles-api.model';

const STATUS_COLOR: Record<ApiKeyRow['status'], string> = {
  [API_KEY_STATUS.ACTIVE]: 'var(--signal-success-85)',
  [API_KEY_STATUS.EXPIRED]: 'var(--signal-error-85)',
  [API_KEY_STATUS.REVOKED]: 'var(--surface-background-mid)',
};

const INTERNES_COLUMNS: ActeeDataTableHeaderConfiguration[] = [
  { title: CLES_API_COLUMNS.key, width: '11.875rem' },
  { title: CLES_API_COLUMNS.portee, width: '7.5rem' },
  { title: CLES_API_COLUMNS.data, width: '10.625rem' },
  { title: CLES_API_COLUMNS.createdAt, width: '6.875rem' },
  { title: CLES_API_COLUMNS.expiresAt, width: '8.75rem' },
  { title: CLES_API_COLUMNS.lastCall, width: '6.875rem' },
  { title: CLES_API_COLUMNS.status, width: '5.9375rem' },
  { title: CLES_API_COLUMNS.actions },
];

const COLLECTIVITES_COLUMNS: ActeeDataTableHeaderConfiguration[] = [
  { title: CLES_API_COLUMNS.key, width: '11.875rem' },
  { title: CLES_API_COLUMNS.owner, width: '12.5rem' },
  { title: CLES_API_COLUMNS.data, width: '10.625rem' },
  { title: CLES_API_COLUMNS.createdAt, width: '6.875rem' },
  { title: CLES_API_COLUMNS.expiresAt, width: '8.75rem' },
  { title: CLES_API_COLUMNS.lastCall, width: '6.875rem' },
  { title: CLES_API_COLUMNS.status, width: '5.9375rem' },
  { title: CLES_API_COLUMNS.actions },
];

const SORTABLE = new Set<string>(CLES_API_SORTABLE_COLUMNS);
const COLLECTIVITES_SORTABLE = new Set<string>(CLES_API_COLLECTIVITES_SORTABLE_COLUMNS);

@Component({
  selector: 'ipper-cles-api-internes-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActeeDataTableComponent,
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    ContextMenuDirective,
  ],
  templateUrl: './cles-api-internes-table.component.html',
  styleUrl: './cles-api-internes-table.component.less',
  host: {
    '[class.collectivites]': 'variant() === "collectivites"',
  },
})
export class ClesApiInternesTableComponent {
  private readonly _facade = inject(CLES_API_LIST);
  private readonly _actions = inject(ClesApiFacade);

  readonly variant = input<'internes' | 'collectivites'>('internes');

  protected readonly dataTable = this._facade.dataTable;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortTogglesActive = this._facade.sortTogglesActive;
  protected readonly columns = computed(() =>
    this.variant() === 'collectivites' ? COLLECTIVITES_COLUMNS : INTERNES_COLUMNS,
  );
  protected readonly tableLabel = computed(() =>
    this.variant() === 'collectivites'
      ? 'Clés API des collectivités'
      : 'Clés API internes',
  );
  protected readonly actionsColumn = CLES_API_COLUMNS.actions;

  protected isSortable(title: string): boolean {
    const sortable =
      this.variant() === 'collectivites' ? COLLECTIVITES_SORTABLE : SORTABLE;
    return sortable.has(title);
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

  protected statusColor(status: ApiKeyRow['status']): string {
    return STATUS_COLOR[status];
  }

  protected rowMenu(key: ApiKeyRow): MenuAction[] {
    const actions: MenuAction[] = [];
    if (key.canEdit) {
      actions.push({ label: 'Modifier', action: () => this.edit(key) });
    }
    if (key.canRenew) {
      actions.push({ label: 'Renouveler', action: () => this.renew(key) });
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

  protected edit(key: ApiKeyRow): void {
    this._actions.editKey(key);
  }

  protected renew(key: ApiKeyRow): void {
    this._actions.renewKey(key);
  }

  protected revoke(key: ApiKeyRow): void {
    const organisme =
      this.variant() === 'collectivites' && key.organisme !== '—'
        ? key.organisme
        : undefined;
    void this._actions.revokeKey(key, organisme);
  }
}
