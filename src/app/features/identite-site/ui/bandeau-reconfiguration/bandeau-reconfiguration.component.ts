import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-bandeau-reconfiguration',
  imports: [ButtonDirective, IconComponent],
  templateUrl: './bandeau-reconfiguration.component.html',
  styleUrl: './bandeau-reconfiguration.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BandeauReconfigurationComponent {
  private _facade = inject(IdentiteSiteFacade);

  public openReconfigurationModal(): void {
    this._facade.openReconfigurationModal();
  }
}
