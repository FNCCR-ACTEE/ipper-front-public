import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { LinkComponent } from '@shared/components/link/link.component';
import { NoAccessFacade } from '../no-access.facade';

@Component({
  selector: 'ipper-no-access',
  templateUrl: './no-access.component.html',
  styleUrl: './no-access.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LinkComponent, ButtonDirective],
})
export class NoAccessComponent {
  private readonly _facade = inject(NoAccessFacade);

  protected readonly connectedUserEmail = this._facade.connectedUserEmail;
  protected readonly isPrivateOrganisme = this._facade.isPrivateOrganisme;

  protected disconnect(): void {
    this._facade.disconnect();
  }

  protected openFirstConnexion(): void {
    this._facade.openFirstConnexion();
  }
}
