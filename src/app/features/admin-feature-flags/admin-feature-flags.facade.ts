import { inject, Injectable } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { FeatureFlagState } from '@domains/admin/feature-flags/feature-flag-states.models';
import { AdminFeatureFlagStatesStore } from '@domains/admin/feature-flags/feature-flag-states.store';
import { FeatureFlagRow } from './admin-feature-flags.models';
import { AdminFeatureFlagsStore } from './admin-feature-flags.store';

@Injectable()
export class AdminFeatureFlagsFacade {
  private readonly _store = inject(AdminFeatureFlagsStore);
  private readonly _statesStore = inject(AdminFeatureFlagStatesStore);
  private readonly _notification = inject(NotificationService);

  readonly rows = this._store.rows;
  readonly isLoading = this._store.isLoading;
  readonly error = this._store.error;
  readonly canWrite = this._store.canWrite;
  readonly obsoleteFlags = this._store.obsoleteFlags;
  readonly canDelete = this._store.canDelete;

  reload(): void {
    this._statesStore.reload();
  }

  async toggle(row: FeatureFlagRow, isEnabled: boolean): Promise<void> {
    const result = await this._statesStore.replace({ name: row.name, isEnabled });
    if (result.status === 'success') {
      this._notification.success({
        description: `« ${row.label} » ${isEnabled ? 'activée' : 'désactivée'} pour tout l'environnement.`,
      });
    } else if (result.status === 'error') {
      this._notification.error({
        description: `Impossible de modifier « ${row.label} ».`,
      });
    }
  }

  async deleteObsolete(flag: FeatureFlagState): Promise<void> {
    const result = await this._statesStore.remove(flag.name);
    if (result.status === 'success') {
      this._notification.success({ description: `Flag « ${flag.name} » supprimé.` });
    } else if (result.status === 'error') {
      this._notification.error({
        description: `Impossible de supprimer le flag « ${flag.name} ».`,
      });
    }
  }
}
