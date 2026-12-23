import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeleteSiteFacade } from '@features/delete-site/delete-site.facade';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

@Component({
  selector: 'ipper-delete-site-reason',
  imports: [ButtonCardComponent, IconComponent, TooltipDirective, InfoboxComponent],
  templateUrl: './delete-site-reason.component.html',
  styleUrls: ['./../delete-site.shared.less', './delete-site-reason.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteSiteReasonComponent {
  private readonly _facade = inject(DeleteSiteFacade);

  protected readonly reason = this._facade.reason;
}
