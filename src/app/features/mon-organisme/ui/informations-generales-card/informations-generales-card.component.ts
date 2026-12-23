import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { MonOrganismeFacade } from '../../mon-organisme.facade';

@Component({
  selector: 'ipper-informations-generales-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DetailsCardComponent, IconComponent, ButtonDirective, SirenPipe],
  templateUrl: './informations-generales-card.component.html',
  styleUrl: './informations-generales-card.component.less',
})
export class InformationsGeneralesCardComponent {
  private readonly _facade = inject(MonOrganismeFacade);

  protected readonly siren = this._facade.siren;
  protected readonly administratorsTitle = this._facade.administratorsTitle;
  protected readonly administratorNames = this._facade.administratorNames;
  protected readonly hasNoAdministrator = this._facade.hasNoAdministrator;

  protected proposeAdmin(): void {
    void this._facade.proposeAdmin();
  }
}
