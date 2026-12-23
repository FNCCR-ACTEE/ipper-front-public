import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from '@angular/core';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'actee-accordeon',
  imports: [ButtonLinkComponent, IconComponent, ButtonComponent],
  templateUrl: './accordeon.component.html',
  styleUrl: './accordeon.component.less',
})
export class AccordeonComponent {
  public readonly opened = model<boolean>(false);
  public readonly compact = input(false, { transform: booleanAttribute });

  /**
   * Ouvre ou ferme l'accordeon selon son état actuel
   */
  protected toggleAccordeon(): void {
    this.opened.set(!this.opened());
  }
}

@Component({
  selector: 'actee-accordeon-header',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordeonHeader {}

@Component({
  selector: 'actee-accordeon-content',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordeonContent {}
