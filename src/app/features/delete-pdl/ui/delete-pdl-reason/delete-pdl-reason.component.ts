import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeletePdlFacade } from '@features/delete-pdl/delete-pdl.facade';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

@Component({
  selector: 'ipper-delete-pdl-reason',
  imports: [ButtonCardComponent, IconComponent, TooltipDirective, InfoboxComponent],
  templateUrl: './delete-pdl-reason.component.html',
  styleUrls: ['./../delete-pdl.shared.less', './delete-pdl-reason.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeletePdlReasonComponent {
  private readonly _facade = inject(DeletePdlFacade);

  protected readonly reason = this._facade.reason;
}
