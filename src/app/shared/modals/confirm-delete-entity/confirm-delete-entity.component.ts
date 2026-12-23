import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ModalService } from '../../components/modal/modal.service';

export interface ConfirmDeleteEntityData {
  message: string;
  cancelLabel?: string;
  confirmLabel?: string;
}

function isConfirmDeleteEntityData(data: unknown): data is ConfirmDeleteEntityData {
  return typeof data === 'object' && data !== null && 'message' in data;
}

@Component({
  selector: 'ipper-confirm-delete-entity',
  imports: [ButtonComponent],
  templateUrl: './confirm-delete-entity.component.html',
  styleUrl: './confirm-delete-entity.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDeleteEntityComponent {
  private readonly _modalService = inject(ModalService);

  private readonly _data = computed(() => {
    const data = this._modalService.data();
    return isConfirmDeleteEntityData(data) ? data : undefined;
  });

  protected readonly message = computed(() => this._data()?.message ?? '');
  protected readonly cancelLabel = computed(() => this._data()?.cancelLabel ?? 'Annuler');
  protected readonly confirmLabel = computed(
    () => this._data()?.confirmLabel ?? 'Confirmer',
  );

  protected close(value: boolean): void {
    this._modalService.close({ type: 'close', value });
  }
}
