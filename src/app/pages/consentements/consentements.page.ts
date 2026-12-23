import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConsentementsFacade } from '@features/consentements/consentements.facade';
import { ConsentementsFormService } from '@features/consentements/form/consentements-form.service';
import { ConsentementsContentComponent } from '@features/consentements/ui/consentements-content/consentements-content.component';
import { ConsentementsFooterComponent } from '@features/consentements/ui/consentements-footer/consentements-footer.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';

@Component({
  selector: 'ipper-consentements-page',
  templateUrl: './consentements.page.html',
  styleUrl: './consentements.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    ConsentementsContentComponent,
    ConsentementsFooterComponent,
    ButtonComponent,
    IconComponent,
    RouterOutlet,
  ],
  providers: [ConsentementsFormService, ConsentementsFacade],
})
export class ConsentementsPage {
  private readonly _facade = inject(ConsentementsFacade);

  leavePage(): void {
    this._facade.leavePage();
  }

  onAuthorizeConfirmed(): void {
    console.log('onAuthorizeConfirmed');
  }
}
