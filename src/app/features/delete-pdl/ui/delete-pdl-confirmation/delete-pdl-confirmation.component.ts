import { NgPlural, NgPluralCase } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeletePdlFacade } from '@features/delete-pdl/delete-pdl.facade';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

@Component({
  selector: 'ipper-delete-pdl-confirmation',
  imports: [
    BadgeComponent,
    IconComponent,
    InfoboxComponent,
    TooltipDirective,
    NgPlural,
    NgPluralCase,
  ],
  templateUrl: './delete-pdl-confirmation.component.html',
  styleUrls: ['./../delete-pdl.shared.less', './delete-pdl-confirmation.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeletePdlConfirmationComponent {
  private readonly _facade = inject(DeletePdlFacade);

  protected readonly pdlName = this._facade.pdlName;
  protected readonly reason = this._facade.reason;
  protected readonly sites = this._facade.sites;
  protected readonly isMultiSite = this._facade.isMultiSite;
  protected readonly dataCount = this._facade.dataCount;
}
