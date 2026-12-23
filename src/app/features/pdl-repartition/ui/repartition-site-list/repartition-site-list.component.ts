import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { PdlRepartitionFacade } from '@features/pdl-repartition/pdl-repartition.facade';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';

@Component({
  selector: 'ipper-repartition-site-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ButtonLinkComponent,
    TooltipDirective,
    CheckOverflowDirective,
  ],
  templateUrl: './repartition-site-list.component.html',
  styleUrl: './repartition-site-list.component.less',
})
export class RepartitionSiteListComponent {
  private readonly _facade = inject(PdlRepartitionFacade);

  readonly modifySelection = output<void>();

  protected readonly visibleSites = this._facade.visibleSites;
  protected readonly remainingSitesCount = this._facade.remainingSitesCount;

  protected onModifySelection(): void {
    this.modifySelection.emit();
  }
}
