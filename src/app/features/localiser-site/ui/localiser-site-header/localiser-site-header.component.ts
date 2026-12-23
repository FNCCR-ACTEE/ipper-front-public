import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TunnelStepperComponent } from '@shared/components/tunnel-stepper/tunnel-stepper.component';
import { LocaliserSiteFacade } from '@features/localiser-site/localiser-site.facade';
import { LOCALISER_SITE_STEPS } from '@features/localiser-site/localiser-site-steps.constants';

@Component({
  selector: 'ipper-localiser-site-header',
  imports: [ButtonComponent, IconComponent, TunnelStepperComponent],
  templateUrl: './localiser-site-header.component.html',
  styleUrl: './localiser-site-header.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LocaliserSiteHeaderComponent {
  private readonly _facade = inject(LocaliserSiteFacade);
  protected readonly steps = LOCALISER_SITE_STEPS;
  protected readonly nonLocatedSiteLength = this._facade.nonLocatedSiteLength;

  protected leaveTunnel(): void {
    this._facade.leaveTunnel();
  }
}
