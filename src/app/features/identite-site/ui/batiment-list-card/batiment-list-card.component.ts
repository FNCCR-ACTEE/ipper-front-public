import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Component, inject } from '@angular/core';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import { BatimentCardComponent } from '@features/identite-site/ui/batiment-card/batiment-card.component';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';

@Component({
  selector: 'ipper-batiment-list-card',
  imports: [DetailsCardComponent, IconComponent, BatimentCardComponent],
  templateUrl: './batiment-list-card.component.html',
  styleUrl: './batiment-list-card.component.less',
})
export class BatimentListCardComponent {
  private readonly _facade = inject(IdentiteSiteFacade);

  protected readonly batiments = this._facade.batiments;

  goToBatiment(batId: string): void {
    this._facade.showBatiment(batId);
  }
}
