import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ClesApiComponent } from '@features/cles-api/ui/cles-api.component';

@Component({
  selector: 'ipper-admin-cles-api-page',
  imports: [ClesApiComponent],
  templateUrl: './admin-cles-api.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminClesApiPage {}
