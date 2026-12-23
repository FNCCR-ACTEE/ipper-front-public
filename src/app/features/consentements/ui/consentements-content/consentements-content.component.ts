import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConsentementsFacade } from '@features/consentements/consentements.facade';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-consentements-content',
  templateUrl: './consentements-content.component.html',
  styleUrl: './consentements-content.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, IconComponent],
})
export class ConsentementsContentComponent {
  private readonly _facade = inject(ConsentementsFacade);

  public viewPartners(): void {
    this._facade.viewPartners();
  }

  public viewConcernedPdls(): void {
    this._facade.viewConcernedPdls();
  }
}
