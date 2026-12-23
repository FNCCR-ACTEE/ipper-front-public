import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { ConfigurationPerimetreFacade } from '@features/configuration-perimetre/configuration-perimetre.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-declaration-perimetre',
  imports: [
    ButtonDirective,
    IconComponent,
    CheckboxComponent,
    FieldLabelComponent,
    FormField,
  ],
  templateUrl: './declaration-perimetre.component.html',
  styleUrl: './declaration-perimetre.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeclarationPerimetreComponent {
  private readonly _facade = inject(ConfigurationPerimetreFacade);

  protected readonly op = this._facade.op;
  protected readonly isDeclarationPending = this._facade.isDeclarationPending;
  protected readonly declaration = signal<boolean>(false);
  protected readonly form = form(this.declaration, (schema) => {
    required(schema);
  });

  protected close(): void {
    this._facade.closeDeclarationPerimetreModal();
  }

  protected confirm(): void {
    void this._facade.confirmDeclarationPerimetre();
  }
}
