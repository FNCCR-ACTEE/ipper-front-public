import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { TYPE_RATTACHEMENT } from '@domains/pdls/models/pdl-type-rattachement.model';
import { CreatePdlFacade } from '../../create-pdl.facade';

@Component({
  selector: 'ipper-select-type-rattachement',
  imports: [NgOptimizedImage],
  templateUrl: './select-type-rattachement.component.html',
  styleUrl: './select-type-rattachement.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectTypeRattachementComponent {
  private readonly _facade = inject(CreatePdlFacade);

  protected readonly isSitesBatimentsSelected = computed(
    () => this._facade.typeRattachement() === TYPE_RATTACHEMENT.SITES_BATIMENTS,
  );
  protected readonly isEclairagePublicSelected = computed(
    () => this._facade.typeRattachement() === TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE,
  );

  protected selectSitesBatiments(): void {
    this._facade.setTypeRattachement(TYPE_RATTACHEMENT.SITES_BATIMENTS);
  }

  protected selectEclairagePublic(): void {
    this._facade.setTypeRattachement(TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE);
  }
}
