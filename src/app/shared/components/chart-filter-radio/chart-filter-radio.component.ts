import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { booleanAttribute, Component, input, output } from '@angular/core';

@Component({
  selector: 'ipper-chart-filter-radio',
  imports: [IconComponent],
  templateUrl: './chart-filter-radio.component.html',
  styleUrl: './chart-filter-radio.component.less',
})
export class ChartFilterRadioComponent {
  public selected = input(false, { transform: booleanAttribute });
  public color = input<string>('');
  public clicked = output<void>();

  public handleClick(): void {
    this.clicked.emit();
  }
}
