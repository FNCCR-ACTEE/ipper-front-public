import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import {
  ActeeDataTableDataConfiguration,
  ActeeDataTableHeaderConfiguration,
} from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { EmptyContainerIconComponent } from '@shared/components/empty-container-icon/empty-container-icon.component';
import { LoaderComponent } from '@shared/components/loader/loader.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { AdminAssistantsIaFacade } from '../admin-assistants-ia.facade';
import { McpAuthorizationRow } from '../admin-assistants-ia.models';

const USER_HEADER: ActeeDataTableHeaderConfiguration = { title: 'Utilisateur' };
const AUTHORIZATION_HEADERS: ActeeDataTableHeaderConfiguration[] = [
  { title: 'Assistant' },
  { title: 'Droits', width: '180px' },
  { title: 'Statut', width: '140px' },
  { title: 'Autorisé le', width: '150px' },
  { title: 'Dernière utilisation', width: '170px' },
  { title: 'Actions', width: '190px' },
];

@Component({
  selector: 'ipper-admin-assistants-ia',
  imports: [
    PageHeaderComponent,
    LoaderComponent,
    EmptyContainerIconComponent,
    ActeeDataTableComponent,
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    InfoboxComponent,
    DatePipe,
  ],
  templateUrl: './admin-assistants-ia.component.html',
  styleUrl: './admin-assistants-ia.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAssistantsIaComponent {
  private readonly _facade = inject(AdminAssistantsIaFacade);

  protected readonly mcpUrl = this._facade.mcpUrl;
  protected readonly isConfigLoading = this._facade.isConfigLoading;
  protected readonly claudeCodeCommand = this._facade.claudeCodeCommand;
  protected readonly canManageAll = this._facade.canManageAll;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly isEmpty = this._facade.isEmpty;
  protected readonly error = this._facade.error;

  // The user column only makes sense to whoever sees every user's authorizations.
  protected readonly tableHeaders = computed(() =>
    this.canManageAll() ? [USER_HEADER, ...AUTHORIZATION_HEADERS] : AUTHORIZATION_HEADERS,
  );

  protected readonly dataTable = computed<
    ActeeDataTableDataConfiguration<McpAuthorizationRow>[]
  >(() => this._facade.rows().map((row) => ({ id: row.id, data: row })));

  protected copyConnectorUrl(): void {
    void this._facade.copyConnectorUrl();
  }

  protected copyClaudeCodeCommand(): void {
    void this._facade.copyClaudeCodeCommand();
  }

  protected reload(): void {
    this._facade.reload();
  }

  protected revoke(row: McpAuthorizationRow): void {
    void this._facade.revoke(row);
  }
}
