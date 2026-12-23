import { _IdGenerator } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { ArmoireFormModel } from '@domains/pdls/form/armoire-form.model';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { AdresseBan } from '@domains/sites/site-creation.models';
import { ArmoireFormComponent } from '@shared/components/pdl/armoire-form/armoire-form.component';
import { PdlEnergySummaryComponent } from '@shared/components/pdl/pdl-energy-summary/pdl-energy-summary.component';

@Component({
  selector: 'ipper-armoire-rattachement',
  imports: [ArmoireFormComponent, PdlEnergySummaryComponent],
  templateUrl: './armoire-rattachement.component.html',
  styleUrl: './armoire-rattachement.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArmoireRattachementComponent {
  readonly form = input.required<FieldTree<ArmoireFormModel>>();
  readonly pdlName = input.required<string>();
  readonly pdlIdentifier = input.required<string>();
  readonly titleLevel = input.required<1 | 2>();
  readonly typeEnergie = input<TypeEnergie>();
  readonly adresseSuggestions = input<AdresseBan[]>([]);

  readonly adresseSearchChange = output<string>();

  protected readonly titleId = inject(_IdGenerator).getId('armoire-rattachement-title');
}
