import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  output,
} from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'actee-sidebar-item',
  imports: [IconComponent, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar-item.component.html',
  styleUrls: ['./sidebar-item.component.less'],
})
export class SidebarItemComponent {
  readonly bordered = input(false, { transform: booleanAttribute });
  readonly active = input(false, { transform: booleanAttribute });
  readonly outstanding = input(false, { transform: booleanAttribute });
  readonly expandable = input(false, { transform: booleanAttribute });
  readonly expanded = model<boolean>(false);
  readonly clicked = output<void>();

  protected handleClick(): void {
    if (this.expandable()) {
      this.expanded.set(!this.expanded());
    } else {
      this.clicked.emit();
    }
  }
}
