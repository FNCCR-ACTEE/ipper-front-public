import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { MonOrganismeFacade } from '../../mon-organisme.facade';

@Component({
  selector: 'ipper-equipe-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DetailsCardComponent, IconComponent, ButtonDirective],
  templateUrl: './equipe-card.component.html',
  styleUrl: './equipe-card.component.less',
})
export class EquipeCardComponent {
  private readonly _facade = inject(MonOrganismeFacade);

  protected readonly hasTeam = this._facade.hasTeam;
  protected readonly teamLoadFailed = this._facade.teamLoadFailed;
  protected readonly canManageTeam = this._facade.canManageTeam;
  protected readonly members = this._facade.teamMembers;
  protected readonly summary = this._facade.teamSummary;

  protected manageTeam(): void {
    this._facade.manageTeam();
  }
}
