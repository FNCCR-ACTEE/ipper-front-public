import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { HpeFormComponent } from '@shared/components/hpe-form/hpe-form.component';
import { IdentiteBatimentFacade } from '@features/identite-batiment/identite-batiment.facade';

@Component({
  selector: 'ipper-hpe-modal',
  imports: [
    ButtonDirective,
    BadgeComponent,
    IconComponent,
    InfoboxComponent,
    HpeFormComponent,
  ],
  templateUrl: './hpe-modal.component.html',
  styleUrl: './hpe-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HpeModalComponent {
  private readonly _batimentsFacade = inject(IdentiteBatimentFacade);

  protected readonly form = this._batimentsFacade.hpeForm;

  protected close(): void {
    this._batimentsFacade.closeHpeModal();
  }

  protected validate(): void {
    this._batimentsFacade.saveHpe();
  }
}
