import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { ClesApiFacade } from '../cles-api.facade';
import { ClesApiTabsComponent } from './cles-api-tabs/cles-api-tabs.component';

@Component({
  selector: 'ipper-cles-api',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ClesApiFacade],
  imports: [
    PageHeaderComponent,
    ButtonDirective,
    IconComponent,
    ClesApiTabsComponent,
    RouterOutlet,
  ],
  templateUrl: './cles-api.component.html',
  styleUrl: './cles-api.component.less',
})
export class ClesApiComponent {
  private readonly _facade = inject(ClesApiFacade);

  protected readonly showCreateButton = this._facade.showCreateButton;

  protected createKey(): void {
    this._facade.createKey();
  }
}
