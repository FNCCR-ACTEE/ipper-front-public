import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DEMANDES_AJOUTS_LIST_FACADE } from '../../demandes-ajouts-list.facade';
import { DemandesAjoutsPrivesFacade } from '../../demandes-ajouts-prives.facade';
import { DemandesAjoutsPrivesStore } from '../../demandes-ajouts-prives.store';
import { DemandesAjoutsPrivesTableComponent } from '../demandes-ajouts-prives-table/demandes-ajouts-prives-table.component';
import { DemandesAjoutsToolbarComponent } from '../demandes-ajouts-toolbar/demandes-ajouts-toolbar.component';

@Component({
  selector: 'ipper-demandes-ajouts-prives',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    DemandesAjoutsPrivesStore,
    DemandesAjoutsPrivesFacade,
    { provide: DEMANDES_AJOUTS_LIST_FACADE, useExisting: DemandesAjoutsPrivesFacade },
  ],
  imports: [
    DemandesAjoutsToolbarComponent,
    DemandesAjoutsPrivesTableComponent,
    RouterOutlet,
  ],
  template: `
    <ipper-demandes-ajouts-toolbar />
    <ipper-demandes-ajouts-prives-table />
    <router-outlet />
  `,
})
export class DemandesAjoutsPrivesComponent {}
