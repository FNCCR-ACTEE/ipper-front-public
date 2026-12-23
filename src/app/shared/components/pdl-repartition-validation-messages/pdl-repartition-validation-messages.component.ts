import { NgPlural, NgPluralCase } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-pdl-repartition-validation-messages',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, NgPlural, NgPluralCase],
  templateUrl: './pdl-repartition-validation-messages.component.html',
  styleUrl: './pdl-repartition-validation-messages.component.less',
})
export class PdlRepartitionValidationMessagesComponent {
  readonly missedPercentage = input.required<number>();
  readonly totalPercentage = input.required<number>();
}
