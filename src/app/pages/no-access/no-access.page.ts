import { Component } from '@angular/core';
import { NoAccessFacade } from '@features/no-access/no-access.facade';
import { NoAccessStore } from '@features/no-access/no-access.store';
import { NoAccessComponent } from '@features/no-access/ui/no-access.component';

@Component({
  selector: 'ipper-no-access-page',
  templateUrl: './no-access.page.html',
  imports: [NoAccessComponent],
  providers: [NoAccessFacade, NoAccessStore],
})
export class NoAccessPage {}
