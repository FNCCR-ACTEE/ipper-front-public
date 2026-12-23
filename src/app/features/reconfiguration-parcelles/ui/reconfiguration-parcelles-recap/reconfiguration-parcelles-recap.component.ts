import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { UsagePipe } from '@shared/pipes/usage.pipe';
import { NoValuePipe } from '@shared/pipes/no-value.pipe';
import { ReconfigurationParcellesFacade } from '../../reconfiguration-parcelles.facade';

@Component({
  selector: 'ipper-reconfiguration-parcelles-recap',
  imports: [BadgeComponent, IconComponent, UsagePipe, NoValuePipe],
  templateUrl: './reconfiguration-parcelles-recap.component.html',
  styleUrl: './reconfiguration-parcelles-recap.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconfigurationParcellesRecapComponent {
  private readonly _facade = inject(ReconfigurationParcellesFacade);

  protected readonly siteRecap = this._facade.siteRecap;
}
