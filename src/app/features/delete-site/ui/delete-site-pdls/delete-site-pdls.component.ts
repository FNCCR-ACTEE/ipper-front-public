import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeleteSiteFacade } from '@features/delete-site/delete-site.facade';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';

@Component({
  selector: 'ipper-delete-site-pdls',
  imports: [
    BadgeComponent,
    IconComponent,
    IconEnergyComponent,
    ButtonCardComponent,
    InfoboxComponent,
  ],
  templateUrl: './delete-site-pdls.component.html',
  styleUrls: ['./../delete-site.shared.less', './delete-site-pdls.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteSitePdlsComponent {
  private readonly _facade = inject(DeleteSiteFacade);

  protected readonly sitePdls = this._facade.sitePdls;
  protected readonly isDissociate = this._facade.isDissociate;
  protected readonly isDelete = this._facade.isDelete;
  protected readonly addToDissociate = this._facade.addToDissociate;
  protected readonly addToDelete = this._facade.addToDelete;
}
