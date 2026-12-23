import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { NgPlural, NgPluralCase } from '@angular/common';
import { Component, inject, WritableSignal } from '@angular/core';
import { ModalService } from '@shared/components/modal/modal.service';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { CheckSiteWarningData } from './check-site-warning.model';

@Component({
  selector: 'ipper-check-site-warning',
  imports: [
    NgPlural,
    NgPluralCase,
    ButtonDirective,
    TooltipDirective,
    CheckOverflowDirective,
  ],
  templateUrl: './check-site-warning.component.html',
  styleUrl: './check-site-warning.component.less',
})
export class CheckSiteWarningComponent {
  private readonly _service = inject(ModalService);
  protected readonly data = this._service.data as WritableSignal<CheckSiteWarningData>;

  public close(): void {
    this._service.close();
  }
}
