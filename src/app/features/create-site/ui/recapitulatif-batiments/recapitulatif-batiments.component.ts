import { Component, computed, inject } from '@angular/core';
import {
  AccordeonComponent,
  AccordeonContent,
  AccordeonHeader,
} from '@shared/components/accordeon/accordeon.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { UsagePipe } from '@shared/pipes/usage.pipe';
import { LayerKey } from '@domains/sites/site-creation.models';
import { CreateSiteFacade } from '../../create-site.facade';

@Component({
  selector: 'ipper-recapitulatif-batiments',
  imports: [
    AccordeonComponent,
    IconComponent,
    AccordeonContent,
    AccordeonHeader,
    UsagePipe,
  ],
  templateUrl: './recapitulatif-batiments.component.html',
  styleUrl: './recapitulatif-batiments.component.less',
})
export class RecapitulatifBatimentsComponent {
  private _facade = inject(CreateSiteFacade);

  public readonly formValues = this._facade.form().value;
  public readonly siteAdresse = this._facade.siteAdress;
  public readonly buildingAdresses = computed(() => {
    const formValues = this.formValues();
    return formValues.batiments.map((batiment) =>
      this._facade.formatBatimentAdresse(batiment.adressePrincipale),
    );
  });
  protected readonly buildingColors = this._facade.buildingColors;

  public selectedBatiment = this._facade.selectedBatiment;

  public toggleBatiment(batimentIndex: LayerKey): void {
    const selectedBatiment = this.selectedBatiment();
    if (selectedBatiment === batimentIndex) {
      this._facade.clearSelectedBatiment();
    } else {
      this._facade.setSelectedBatiment(batimentIndex);
    }
  }
}
