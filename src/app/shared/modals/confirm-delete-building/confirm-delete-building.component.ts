import { Component, computed, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { ModalClose, ModalService } from '../../components/modal/modal.service';

export interface ConfirmDeleteBuildingData {
  buildingName: string;
  hasPdl: boolean;
}

@Component({
  selector: 'ipper-confirm-delete-building',
  imports: [IconComponent, InfoboxComponent, ButtonDirective],
  templateUrl: './confirm-delete-building.component.html',
  styleUrl: './confirm-delete-building.component.less',
})
export class ConfirmDeleteBuildingComponent {
  private _modalService = inject(ModalService);
  private readonly _data = computed(
    () => this._modalService.data() as ConfirmDeleteBuildingData,
  );
  readonly buildingName = computed(() => this._data().buildingName);
  readonly hasPdl = computed(() => this._data().hasPdl);

  public close(): void {
    this._modalService.close();
  }

  public confirm(): void {
    const closeValue: ModalClose<boolean> = {
      type: 'close',
      value: true,
    };
    this._modalService.close(closeValue);
  }
}
