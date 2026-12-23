import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AdminVerificationsPerimetreStore } from '@domains/admin/declarations-op-enfants/verifications-perimetre.store';
import { VerificationsPerimetreFacade } from '../../verifications-perimetre.facade';
import { VerificationsPerimetreStore } from '../../verifications-perimetre.store';
import { VerificationsPerimetreTableComponent } from '../verifications-perimetre-table/verifications-perimetre-table.component';
import { VerificationsPerimetreToolbarComponent } from '../verifications-perimetre-toolbar/verifications-perimetre-toolbar.component';

@Component({
  selector: 'ipper-verifications-perimetre',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    AdminVerificationsPerimetreStore,
    VerificationsPerimetreStore,
    VerificationsPerimetreFacade,
  ],
  imports: [
    VerificationsPerimetreToolbarComponent,
    VerificationsPerimetreTableComponent,
    RouterOutlet,
  ],
  template: `
    <ipper-verifications-perimetre-toolbar />
    <ipper-verifications-perimetre-table />
    <router-outlet />
  `,
})
export class VerificationsPerimetreComponent {}
