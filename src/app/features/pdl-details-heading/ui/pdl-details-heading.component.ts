import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PdlDetailsHeadingFacade } from '@features/pdl-details-heading/pdl-details-heading.facade';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';

@Component({
  selector: 'ipper-pdl-details-heading',
  imports: [
    IconEnergyComponent,
    IconComponent,
    ButtonDirective,
    TooltipDirective,
    CheckOverflowDirective,
    BadgeComponent,
  ],
  templateUrl: './pdl-details-heading.component.html',
  styleUrl: './pdl-details-heading.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlDetailsHeadingComponent {
  private readonly _facade = inject(PdlDetailsHeadingFacade);

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly selectedPdl = this._facade.selectedPdl;
  protected readonly selectedPdlEnergyInfo = this._facade.selectedPdlEnergyInfo;
  protected readonly selectedPdlName = this._facade.selectedPdlName;
  protected readonly selectedPdlCaption = this._facade.selectedPdlCaption;
  protected readonly selectedPdlSiteNameList = this._facade.selectedPdlSiteNameList;
  protected readonly isOrphan = this._facade.isOrphan;
  protected readonly isEclairagePublic = this._facade.isEclairagePublic;
  protected readonly armoireName = this._facade.armoireName;
  protected readonly isConnectedDistributor = this._facade.isConnectedDistributor;
  protected readonly canDelete = this._facade.canDelete;

  protected onDelete(): void {
    const selectedPdl = this.selectedPdl();
    if (selectedPdl) {
      this._facade.goToDeletePdl(selectedPdl.id);
    }
  }
}
