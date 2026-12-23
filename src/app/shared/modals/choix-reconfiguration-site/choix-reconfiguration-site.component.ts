import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectModal } from '@shared/components/modal/modal.service';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

export type ChoixReconfigurationSite = 'batiments' | 'parcelles';

@Component({
  selector: 'ipper-choix-reconfiguration-site',
  imports: [ButtonCardComponent, IconComponent],
  templateUrl: './choix-reconfiguration-site.component.html',
  styleUrl: './choix-reconfiguration-site.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoixReconfigurationSiteComponent {
  private readonly _modal = injectModal();

  public goToParcellesReconfiguration(): void {
    this._modal.close({
      type: 'close',
      value: 'parcelles' satisfies ChoixReconfigurationSite,
    });
  }

  public goToRnbReconfiguration(): void {
    this._modal.close({
      type: 'close',
      value: 'batiments' satisfies ChoixReconfigurationSite,
    });
  }
}
