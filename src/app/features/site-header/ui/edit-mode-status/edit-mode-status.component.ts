import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { EditBannerComponent } from '@features/site-header/ui/edit-banner/edit-banner.component';

@Component({
  selector: 'ipper-edit-mode-status',
  imports: [EditBannerComponent],
  templateUrl: './edit-mode-status.component.html',
  styleUrl: './edit-mode-status.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditModeStatusComponent {
  private readonly _facade = inject(SiteHeaderFacade);

  protected readonly showBanner = this._facade.showEditBanner;
  protected readonly saveState = this._facade.saveState;
  protected readonly minutesSinceLastSave = this._facade.minutesSinceLastSave;
}
