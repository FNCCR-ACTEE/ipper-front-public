import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PdlDetailsFacade } from '@features/identite-pdl/identite-pdl.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { DetailsPdlComponent } from './details-pdl/details-pdl.component';
import { PdlKpisComponent } from './pdl-kpis/pdl-kpis.component';
import { RattachementEclairagePdlComponent } from './rattachement-eclairage-pdl/rattachement-eclairage-pdl.component';
import { RepartitionPdlComponent } from './repartition-pdl/repartition-pdl.component';

@Component({
  selector: 'ipper-identite-pdl',
  imports: [
    ButtonDirective,
    DetailsPdlComponent,
    IconComponent,
    InfoboxComponent,
    PdlKpisComponent,
    RattachementEclairagePdlComponent,
    RepartitionPdlComponent,
  ],
  templateUrl: './identite-pdl.component.html',
  styleUrl: './identite-pdl.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IdentitePdlComponent {
  private readonly _facade = inject(PdlDetailsFacade);

  protected readonly isEclairagePublic = this._facade.isEclairagePublic;

  protected goToEclairagePublic(): void {
    this._facade.goToEclairagePublic();
  }
}
