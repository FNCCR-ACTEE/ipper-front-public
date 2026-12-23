import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { MonOrganismeFacade } from '../../mon-organisme.facade';

@Component({
  selector: 'ipper-organisme-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonDirective, IconComponent],
  templateUrl: './organisme-header.component.html',
  styleUrl: './organisme-header.component.less',
})
export class OrganismeHeaderComponent {
  private readonly _facade = inject(MonOrganismeFacade);

  protected readonly name = this._facade.organismeName;
  protected readonly initials = this._facade.organismeInitials;
  protected readonly color = this._facade.organismeColor;
  protected readonly type = this._facade.organismeType;

  protected inviteColleagues(): void {
    this._facade.inviteColleagues();
  }
}
