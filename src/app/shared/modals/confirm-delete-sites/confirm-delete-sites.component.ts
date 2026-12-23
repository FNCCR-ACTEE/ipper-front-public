import { NgPlural, NgPluralCase } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { ModalClose, ModalService } from '@shared/components/modal/modal.service';

export interface ConfirmDeleteSitesData {
  count: number;
  hasPdl: boolean;
}

function isConfirmDeleteSitesData(data: unknown): data is ConfirmDeleteSitesData {
  return typeof data === 'object' && data !== null && 'count' in data && 'hasPdl' in data;
}

@Component({
  selector: 'ipper-confirm-delete-sites',
  imports: [ButtonDirective, IconComponent, InfoboxComponent, NgPlural, NgPluralCase],
  templateUrl: './confirm-delete-sites.component.html',
  styleUrl: './confirm-delete-sites.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDeleteSitesComponent {
  private readonly _modalService = inject(ModalService);
  private readonly _data = computed(() => {
    const data = this._modalService.data();
    return isConfirmDeleteSitesData(data) ? data : { count: 0, hasPdl: false };
  });

  protected readonly count = computed(() => this._data().count);
  protected readonly hasPdl = computed(() => this._data().hasPdl);

  protected cancel(): void {
    this._modalService.close({ type: 'close', value: false });
  }

  protected confirm(): void {
    const closeValue: ModalClose<boolean> = { type: 'close', value: true };
    this._modalService.close(closeValue);
  }
}
