import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { PdlRepartitionFacade } from '@features/pdl-repartition/pdl-repartition.facade';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { RepartitionSiteGraphComponent } from '../repartition-site-graph/repartition-site-graph.component';
import { RepartitionSiteNameComponent } from '../repartition-site-name/repartition-site-name.component';

@Component({
  selector: 'ipper-repartition-by-batiment',
  imports: [
    RepartitionSiteNameComponent,
    InputComponent,
    FormField,
    InfoboxComponent,
    TooltipDirective,
    CheckOverflowDirective,
    RepartitionSiteGraphComponent,
  ],
  templateUrl: './repartition-by-batiment.component.html',
  styleUrl: './repartition-by-batiment.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RepartitionByBatimentComponent {
  private readonly _facade = inject(PdlRepartitionFacade);
  protected readonly form = this._facade.repartitionForm;
  protected readonly hasSiteRepartition = this._facade.hasSiteRepartition;
  protected readonly siteList = this._facade.siteList;
  protected readonly siteSummaries = this._facade.siteSummaries;

  protected getBatimentSurface(siteName: string, batimentId: string): number {
    return this._facade.getBatimentSurface(siteName, batimentId);
  }
}
