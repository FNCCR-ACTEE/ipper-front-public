import { inject, Injectable } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { McpAuthorizationsStore } from '@domains/admin/mcp-authorizations/mcp-authorizations.store';
import { injectModal } from '@shared/components/modal/modal.service';
import { McpAuthorizationRow } from './admin-assistants-ia.models';
import { AdminAssistantsIaStore } from './admin-assistants-ia.store';
import { RevokeAuthorizationModalComponent } from './ui/revoke-authorization-modal/revoke-authorization-modal.component';

@Injectable()
export class AdminAssistantsIaFacade {
  private readonly _store = inject(AdminAssistantsIaStore);
  private readonly _authorizationsStore = inject(McpAuthorizationsStore);
  private readonly _notification = inject(NotificationService);
  private readonly _modal = injectModal();

  readonly mcpUrl = this._store.mcpUrl;
  readonly isConfigLoading = this._store.isConfigLoading;
  readonly claudeCodeCommand = this._store.claudeCodeCommand;
  readonly canManageAll = this._store.canManageAll;
  readonly rows = this._store.rows;
  readonly isLoading = this._store.isLoading;
  readonly isEmpty = this._store.isEmpty;
  readonly error = this._store.error;

  constructor() {
    this._authorizationsStore.setAllUsers(this.canManageAll());
  }

  reload(): void {
    this._authorizationsStore.reload();
  }

  async copyConnectorUrl(): Promise<void> {
    await this._copy(this.mcpUrl(), 'URL du connecteur copiée.');
  }

  async copyClaudeCodeCommand(): Promise<void> {
    await this._copy(this.claudeCodeCommand(), 'Commande copiée.');
  }

  async revoke(row: McpAuthorizationRow): Promise<void> {
    const confirmed = await this._modal.open<boolean>({
      type: 'open',
      component: RevokeAuthorizationModalComponent,
      title: "Révoquer l'accès de l'assistant",
    });
    if (!confirmed) return;

    const result = await this._authorizationsStore.revoke(row.id);
    if (result.status === 'success') {
      this._notification.success({ description: `Accès de ${row.clientLabel} révoqué.` });
    } else if (result.status === 'error') {
      this._notification.error({ description: 'Échec de la révocation.' });
    }
  }

  private async _copy(text: string | null, successMessage: string): Promise<void> {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      this._notification.success({ description: successMessage });
    } catch {
      this._notification.error({
        description:
          'Impossible de copier : sélectionnez le texte et copiez-le manuellement.',
      });
    }
  }
}
