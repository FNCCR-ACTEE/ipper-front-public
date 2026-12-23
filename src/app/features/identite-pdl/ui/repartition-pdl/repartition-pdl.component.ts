import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { PdlDetailsFacade } from '@features/identite-pdl/identite-pdl.facade';
import { RepartitionGraphComponent } from '../repartition-graph/repartition-graph.component';
import { RepartitionListComponent } from '../repartition-list/repartition-list.component';

@Component({
  selector: 'ipper-repartition-pdl',
  imports: [
    DetailsCardComponent,
    ButtonLinkComponent,
    IconComponent,
    RepartitionGraphComponent,
    RepartitionListComponent,
    TooltipDirective,
  ],
  templateUrl: './repartition-pdl.component.html',
  styleUrl: './repartition-pdl.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RepartitionPdlComponent {
  private readonly _facade = inject(PdlDetailsFacade);
  protected readonly isRepartitionPerSite = this._facade.isRepartitionPerSite;
  protected readonly isOrphan = this._facade.isOrphan;

  protected editRepartition(): void {
    this._facade.editRepartition();
  }
}
