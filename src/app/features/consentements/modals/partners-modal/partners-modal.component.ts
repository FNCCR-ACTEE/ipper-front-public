import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { ConsentementsFacade } from '@features/consentements/consentements.facade';

@Component({
  selector: 'ipper-partners-modal',
  imports: [InfoboxComponent, IconComponent],
  templateUrl: './partners-modal.component.html',
  styleUrl: './partners-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnersModalComponent {
  private readonly _facade = inject(ConsentementsFacade);

  protected close(): void {
    this._facade.closePartnersModal();
  }
}
