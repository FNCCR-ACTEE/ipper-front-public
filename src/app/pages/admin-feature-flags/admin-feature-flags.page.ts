import { Component } from '@angular/core';
import { AdminFeatureFlagsComponent } from '@features/admin-feature-flags/ui/admin-feature-flags.component';

@Component({
  selector: 'ipper-admin-feature-flags-page',
  imports: [AdminFeatureFlagsComponent],
  templateUrl: './admin-feature-flags.page.html',
  styleUrl: './admin-feature-flags.page.less',
})
export class AdminFeatureFlagsPage {}
