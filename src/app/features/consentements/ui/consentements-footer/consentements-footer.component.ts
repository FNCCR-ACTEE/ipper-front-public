import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { ConsentementsFacade } from '../../consentements.facade';

@Component({
  selector: 'ipper-consentements-footer',
  templateUrl: './consentements-footer.component.html',
  styleUrl: './consentements-footer.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, CheckboxComponent, ButtonComponent],
})
export class ConsentementsFooterComponent {
  private readonly _facade = inject(ConsentementsFacade);

  protected readonly form = this._facade.form;

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this._facade.submitAuthorize();
  }

  protected scrollToConditions(event: Event): void {
    this._facade.scrollToConditions(event);
  }
}
