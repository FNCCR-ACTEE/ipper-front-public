import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { TunnelModalComponent } from '@shared/components/tunnel-modal/tunnel-modal.component';
import { TunnelModalHeaderComponent } from '@shared/components/tunnel-modal/tunnel-modal-header.component';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { OrganismeExcluFacade } from '../organisme-exclu.facade';

const LOGIN_PATH = '/login';

@Component({
  selector: 'ipper-organisme-exclu',
  templateUrl: './organisme-exclu.component.html',
  styleUrl: './organisme-exclu.component.less',
  imports: [
    TunnelModalComponent,
    TunnelModalHeaderComponent,
    ButtonDirective,
    NgOptimizedImage,
    BadgeComponent,
    IconComponent,
    LinkComponent,
    TooltipDirective,
    CheckOverflowDirective,
    SirenPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganismeExcluComponent {
  private readonly _facade = inject(OrganismeExcluFacade);

  protected readonly organisme = this._facade.organisme;
  protected readonly logoutHref = computed(
    () => this.organisme()?.logoutUrl ?? LOGIN_PATH,
  );
}
