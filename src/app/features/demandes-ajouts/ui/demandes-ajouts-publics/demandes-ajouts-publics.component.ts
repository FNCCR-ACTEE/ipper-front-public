import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DEMANDES_AJOUTS_LIST_FACADE } from '../../demandes-ajouts-list.facade';
import { DemandesAjoutsPublicsFacade } from '../../demandes-ajouts-publics.facade';
import { DemandesAjoutsPublicsStore } from '../../demandes-ajouts-publics.store';
import { DemandesAjoutsTableComponent } from '../demandes-ajouts-table/demandes-ajouts-table.component';
import { DemandesAjoutsToolbarComponent } from '../demandes-ajouts-toolbar/demandes-ajouts-toolbar.component';

@Component({
  selector: 'ipper-demandes-ajouts-publics',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    DemandesAjoutsPublicsStore,
    DemandesAjoutsPublicsFacade,
    { provide: DEMANDES_AJOUTS_LIST_FACADE, useExisting: DemandesAjoutsPublicsFacade },
  ],
  imports: [DemandesAjoutsToolbarComponent, DemandesAjoutsTableComponent],
  template: `
    <ipper-demandes-ajouts-toolbar />
    <ipper-demandes-ajouts-table />
  `,
})
export class DemandesAjoutsPublicsComponent {}
