import { ChangeDetectionStrategy, Component } from '@angular/core';
import { OrganismeExcluFacade } from '@features/organisme-exclu/organisme-exclu.facade';
import { OrganismeExcluStore } from '@features/organisme-exclu/organisme-exclu.store';
import { OrganismeExcluComponent } from '@features/organisme-exclu/ui/organisme-exclu.component';

@Component({
  selector: 'ipper-organisme-non-reconnu-page',
  templateUrl: './organisme-non-reconnu.page.html',
  imports: [OrganismeExcluComponent],
  providers: [OrganismeExcluFacade, OrganismeExcluStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganismeNonReconnuPage {}
