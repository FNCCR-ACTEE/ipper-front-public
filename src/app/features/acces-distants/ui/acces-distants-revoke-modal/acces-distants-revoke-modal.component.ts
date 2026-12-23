import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ModalClose, ModalService } from '@shared/components/modal/modal.service';
import { AccesDistantsFacade } from '../../acces-distants.facade';

export interface AccesDistantsRevokeData {
  id: string;
  name: string;
}

const REVOKE_ERROR = 'Impossible de révoquer l’accès à cette clé.';

@Component({
  selector: 'ipper-acces-distants-revoke-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonDirective, IconComponent],
  templateUrl: './acces-distants-revoke-modal.component.html',
  styleUrl: './acces-distants-revoke-modal.component.less',
})
export class AccesDistantsRevokeModalComponent {
  private readonly _modal = inject(ModalService);
  private readonly _facade = inject(AccesDistantsFacade);
  private readonly _pending = signal(false);
  private readonly _error = signal<string | null>(null);

  protected readonly name = computed(() => {
    const data = this._modal.data() as AccesDistantsRevokeData | undefined;
    return data?.name ?? '';
  });
  protected readonly pending = this._pending.asReadonly();
  protected readonly error = this._error.asReadonly();

  protected cancel(): void {
    if (this._pending()) {
      return;
    }
    this._modal.close();
  }

  protected async confirm(): Promise<void> {
    if (this._pending()) {
      return;
    }
    const data = this._modal.data() as AccesDistantsRevokeData | undefined;
    if (!data?.id) {
      this._error.set(REVOKE_ERROR);
      return;
    }
    this._error.set(null);
    this._pending.set(true);
    try {
      const status = await this._facade.confirmRevoke(data.id);
      if (status === 'success') {
        const closeValue: ModalClose<boolean> = { type: 'close', value: true };
        this._modal.close(closeValue);
        return;
      }
      this._error.set(REVOKE_ERROR);
    } catch {
      this._error.set(REVOKE_ERROR);
    } finally {
      this._pending.set(false);
    }
  }
}
