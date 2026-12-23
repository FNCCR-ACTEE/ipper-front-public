import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Component, effect, inject, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { AdminUtilisateursFacade } from '@features/admin-utilisateurs/admin-utilisateurs.facade';

@Component({
  selector: 'ipper-admin-utilisateurs-toolbar',
  imports: [
    InputComponent,
    IconComponent,
    ButtonComponent,
    TooltipDirective,
    FormField,
    FieldLabelComponent,
    CheckboxComponent,
  ],
  templateUrl: './admin-utilisateurs-toolbar.component.html',
  styleUrl: './admin-utilisateurs-toolbar.component.less',
})
export class AdminUtilisateursToolbarComponent {
  private readonly _facade = inject(AdminUtilisateursFacade);
  private readonly _searchModel = signal('');
  protected readonly searchField = form(this._searchModel);
  protected readonly resultsNumber = this._facade.usersLength;
  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly canExport = this._facade.canExport;
  protected readonly pendingOnly = this._facade.pendingOnly;

  constructor() {
    effect(() => {
      this._facade.setSearchQuery(this._searchModel());
    });
  }

  protected clearSearchQuery(): void {
    this._searchModel.set('');
  }

  protected onPendingOnlyChange(checked: boolean): void {
    this._facade.setPendingOnly(checked);
  }

  protected downloadExport(): void {
    this._facade.downloadExport();
  }
}
