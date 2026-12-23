import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LoaderComponent } from '@shared/components/loader/loader.component';
import { ClesApiFacade } from '../../cles-api.facade';
import { CLES_API_LIST } from '../../cles-api-list';
import { ClesApiInternesFacade } from '../../cles-api-internes.facade';
import { ClesApiInternesStore } from '../../cles-api-internes.store';
import { CLES_API_TABS } from '../../cles-api.model';
import { ClesApiInternesTableComponent } from '../cles-api-internes-table/cles-api-internes-table.component';
import { ClesApiInternesToolbarComponent } from '../cles-api-internes-toolbar/cles-api-internes-toolbar.component';

@Component({
  selector: 'ipper-cles-api-internes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    ClesApiInternesStore,
    ClesApiInternesFacade,
    { provide: CLES_API_LIST, useExisting: ClesApiInternesFacade },
  ],
  imports: [
    LoaderComponent,
    ButtonDirective,
    IconComponent,
    ClesApiInternesToolbarComponent,
    ClesApiInternesTableComponent,
    RouterOutlet,
  ],
  templateUrl: './cles-api-internes.component.html',
  styleUrl: './cles-api-internes.component.less',
})
export class ClesApiInternesComponent {
  private readonly _facade = inject(ClesApiInternesFacade);
  private readonly _actions = inject(ClesApiFacade);

  protected readonly isLoading = this._facade.isLoading;
  protected readonly error = this._facade.error;
  protected readonly hasKeys = this._facade.hasKeys;

  constructor() {
    this._actions.rememberTab(CLES_API_TABS.INTERNES);
  }

  protected createKey(): void {
    this._actions.createKey();
  }
}
