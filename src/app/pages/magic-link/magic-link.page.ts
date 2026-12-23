import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AuthenticationFacade } from '@features/authentication/authentication.facade';
import { MagicLinkConsumeComponent } from '@features/authentication/ui/magic-link-consume/magic-link-consume.component';

@Component({
  selector: 'ipper-magic-link-page',
  templateUrl: './magic-link.page.html',
  imports: [MagicLinkConsumeComponent],
  providers: [AuthenticationFacade],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MagicLinkPage {}
