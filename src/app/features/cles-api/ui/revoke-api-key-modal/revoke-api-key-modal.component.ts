import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ModalClose, ModalService } from '@shared/components/modal/modal.service';

export interface RevokeApiKeyModalData {
  name: string;
  organisme?: string;
}

@Component({
  selector: 'ipper-revoke-api-key-modal',
  imports: [ButtonDirective],
  templateUrl: './revoke-api-key-modal.component.html',
  styleUrl: './revoke-api-key-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RevokeApiKeyModalComponent {
  private readonly _modalService = inject(ModalService);

  private readonly _data = computed(
    () => this._modalService.data() as RevokeApiKeyModalData | undefined,
  );

  protected readonly name = computed(() => this._data()?.name ?? '');

  protected readonly suffix = computed(() => {
    const organisme = this._data()?.organisme;
    const owner = organisme ? ` de ${organisme}` : '';
    return `${owner}. Cette action est irréversible.`;
  });

  protected cancel(): void {
    this._modalService.close();
  }

  protected confirm(): void {
    const closeValue: ModalClose<boolean> = { type: 'close', value: true };
    this._modalService.close(closeValue);
  }
}
