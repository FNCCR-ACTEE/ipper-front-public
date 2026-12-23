import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';
import { AuthenticationFacade } from '@features/authentication/authentication.facade';

@Component({
  selector: 'ipper-proconnect-authorize',
  templateUrl: './authorize.component.html',
  styleUrl: './authorize.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthorizeComponent {
  private readonly _facade = inject(AuthenticationFacade);

  constructor() {
    afterNextRender({
      earlyRead: () => {
        this._facade.authorize();
      },
    });
  }
}
