import { Component, inject } from '@angular/core';
import { NgPlural, NgPluralCase } from '@angular/common';
import { PdlRepartitionFacade } from '@features/pdl-repartition/pdl-repartition.facade';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { FormField } from '@angular/forms/signals';
import { RepartitionSiteGraphComponent } from '../repartition-site-graph/repartition-site-graph.component';
import { RepartitionSiteNameComponent } from '../repartition-site-name/repartition-site-name.component';

@Component({
  selector: 'ipper-repartition-by-site',
  imports: [
    RepartitionSiteNameComponent,
    InputComponent,
    FormField,
    NgPlural,
    NgPluralCase,
    RepartitionSiteGraphComponent,
    InfoboxComponent,
  ],
  templateUrl: './repartition-by-site.component.html',
  styleUrl: './repartition-by-site.component.less',
})
export class RepartitionBySiteComponent {
  private readonly _facade = inject(PdlRepartitionFacade);
  protected readonly form = this._facade.repartitionForm;
  protected readonly siteList = this._facade.siteList;
  protected readonly hasBatimentRepartition = this._facade.hasBatimentRepartition;
}
