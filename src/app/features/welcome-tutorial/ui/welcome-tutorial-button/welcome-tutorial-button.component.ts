import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WelcomeTutorialFacade } from '@features/welcome-tutorial/welcome-tutorial.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-welcome-tutorial-button',
  imports: [ButtonDirective, IconComponent],
  templateUrl: './welcome-tutorial-button.component.html',
  styleUrl: './welcome-tutorial-button.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomeTutorialButtonComponent {
  private readonly _facade = inject(WelcomeTutorialFacade);

  protected open(): void {
    this._facade.openFromHome();
  }
}
