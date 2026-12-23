import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgPlural, NgPluralCase } from '@angular/common';
import { DeleteSiteFacade } from '@features/delete-site/delete-site.facade';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';

@Component({
  selector: 'ipper-delete-site-confirmation',
  imports: [
    NgPlural,
    NgPluralCase,
    IconEnergyComponent,
    IconComponent,
    BadgeComponent,
    InfoboxComponent,
  ],
  templateUrl: './delete-site-confirmation.component.html',
  styleUrls: [
    './../delete-site.shared.less',
    './delete-site-confirmation.component.less',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteSiteConfirmationComponent {
  private readonly _facade = inject(DeleteSiteFacade);

  protected readonly sitePdls = this._facade.sitePdls;
  protected readonly reason = this._facade.reason;
  protected readonly siteName = this._facade.siteName;
  protected readonly isDissociate = this._facade.isDissociate;
  protected readonly deletedPdls = this._facade.deletedPdls;
  protected readonly sitePdlsLength = this._facade.sitePdlsLength;
}
