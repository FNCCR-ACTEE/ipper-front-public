import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeleteSiteFacade } from '../delete-site.facade';
import { DeleteSiteReasonComponent } from './delete-site-reason/delete-site-reason.component';
import { DeleteSitePdlsComponent } from './delete-site-pdls/delete-site-pdls.component';
import { DeleteSiteConfirmationComponent } from './delete-site-confirmation/delete-site-confirmation.component';

@Component({
  selector: 'ipper-delete-site',
  imports: [
    DeleteSiteReasonComponent,
    DeleteSitePdlsComponent,
    DeleteSiteConfirmationComponent,
  ],
  templateUrl: './delete-site.component.html',
  styleUrl: './delete-site.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteSiteComponent {
  private readonly _facade = inject(DeleteSiteFacade);
  protected readonly currentStep = this._facade.currentStep;
  protected readonly sitePdlsLength = this._facade.sitePdlsLength;
}
