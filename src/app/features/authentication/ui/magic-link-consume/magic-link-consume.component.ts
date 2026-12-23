import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';
import { LoaderComponent } from '@shared/components/loader/loader.component';
import { AuthenticationFacade } from '@features/authentication/authentication.facade';

@Component({
  selector: 'ipper-magic-link-consume',
  templateUrl: './magic-link-consume.component.html',
  imports: [LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MagicLinkConsumeComponent {
  private readonly _facade = inject(AuthenticationFacade);

  constructor() {
    afterNextRender({
      earlyRead: () => {
        void this._facade.consumeMagicLink();
      },
    });
  }
}
