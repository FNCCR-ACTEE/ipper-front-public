import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';

import { ModalClose, ModalService } from '@shared/components/modal/modal.service';

export interface AdminUserActivationData {
  hasAcceptedCgu: boolean;
}

@Component({
  selector: 'ipper-admin-user-activation',
  imports: [ButtonDirective, IconComponent, InfoboxComponent],
  templateUrl: './admin-user-activation.component.html',
  styleUrl: './admin-user-activation.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUserActivationComponent {
  private readonly _modal = inject(ModalService);

  protected readonly showCguWarning = computed(() => {
    const data = this._modal.data() as AdminUserActivationData | undefined;
    return data?.hasAcceptedCgu === false;
  });

  protected close(): void {
    this._modal.close();
  }

  protected confirmActivate(): void {
    const closeValue: ModalClose<boolean> = {
      type: 'close',
      value: true,
    };
    this._modal.close(closeValue);
  }
}
