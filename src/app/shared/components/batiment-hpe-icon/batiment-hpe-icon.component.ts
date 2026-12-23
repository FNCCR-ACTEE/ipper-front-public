import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { NiveauHpe } from '@domains/batiment/batiment.model';

@Component({
  selector: 'ipper-batiment-hpe-icon',
  imports: [IconComponent, TooltipDirective],
  templateUrl: './batiment-hpe-icon.component.html',
  styleUrl: './batiment-hpe-icon.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BatimentHpeIconComponent {
  niveau = input.required<NiveauHpe>();
  tooltipText = input<string>('');
  tooltipTitle = input<string>('');

  readonly cssClass = computed(
    () => `batiment-hpe-icon batiment-hpe-icon--${this.niveau()}`,
  );
}
