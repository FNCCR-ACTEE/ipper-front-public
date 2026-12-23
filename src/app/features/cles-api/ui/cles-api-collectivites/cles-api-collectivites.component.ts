import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LoaderComponent } from '@shared/components/loader/loader.component';
import { ClesApiFacade } from '../../cles-api.facade';
import { ClesApiCollectivitesFacade } from '../../cles-api-collectivites.facade';
import { ClesApiCollectivitesStore } from '../../cles-api-collectivites.store';
import { CLES_API_LIST } from '../../cles-api-list';
import {
  CLES_API_COLLECTIVITES_SORTABLE_COLUMNS,
  CLES_API_TABS,
} from '../../cles-api.model';
import { ClesApiInternesTableComponent } from '../cles-api-internes-table/cles-api-internes-table.component';
import { ClesApiInternesToolbarComponent } from '../cles-api-internes-toolbar/cles-api-internes-toolbar.component';

@Component({
  selector: 'ipper-cles-api-collectivites',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    ClesApiCollectivitesStore,
    ClesApiCollectivitesFacade,
    { provide: CLES_API_LIST, useExisting: ClesApiCollectivitesFacade },
  ],
  imports: [
    LoaderComponent,
    ClesApiInternesToolbarComponent,
    ClesApiInternesTableComponent,
  ],
  templateUrl: './cles-api-collectivites.component.html',
  styleUrl: './cles-api-collectivites.component.less',
})
export class ClesApiCollectivitesComponent {
  private readonly _facade = inject(ClesApiCollectivitesFacade);
  private readonly _actions = inject(ClesApiFacade);

  protected readonly isLoading = this._facade.isLoading;
  protected readonly error = this._facade.error;
  protected readonly hasKeys = this._facade.hasKeys;
  protected readonly sortableColumns = CLES_API_COLLECTIVITES_SORTABLE_COLUMNS;

  constructor() {
    this._actions.rememberTab(CLES_API_TABS.COLLECTIVITES);
  }
}
