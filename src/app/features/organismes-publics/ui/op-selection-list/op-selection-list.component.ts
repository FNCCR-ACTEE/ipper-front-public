import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { OrganismesPublicsFacade } from '../../organismes-publics.facade';

@Component({
  selector: 'ipper-op-selection-list',
  imports: [FormsModule, ButtonLinkComponent, InputComponent, IconComponent],
  templateUrl: './op-selection-list.component.html',
  styleUrl: './op-selection-list.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OpSelectionListComponent {
  private readonly _facade = inject(OrganismesPublicsFacade);

  protected readonly searchQuery = this._facade.searchQuery;
  protected readonly connectedUserEmail = this._facade.connectedUserEmail;
  protected readonly opList = this._facade.opList;

  protected setQuery(query: string): void {
    this._facade.setSearchQuery(query);
  }

  protected clearSearch(): void {
    this._facade.clearSearch();
  }

  protected selectOp(opId: string): void {
    this._facade.selectOp(opId);
  }

  protected logout(): void {
    this._facade.logout();
  }
}
