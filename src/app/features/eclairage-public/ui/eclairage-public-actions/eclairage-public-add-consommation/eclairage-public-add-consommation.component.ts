import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Component, inject } from '@angular/core';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';

@Component({
  selector: 'ipper-eclairage-public-add-consommation',
  imports: [IconComponent, ButtonComponent, TooltipDirective],
  templateUrl: './eclairage-public-add-consommation.component.html',
  styleUrl: './eclairage-public-add-consommation.component.less',
})
export class EclairagePublicAddConsommationComponent {
  private readonly _facade = inject(EclairagePublicFacade);
  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly canWrite = this._facade.canWrite;

  public openAddConsommation(): void {
    this._facade.openAddConsommation();
  }
}
