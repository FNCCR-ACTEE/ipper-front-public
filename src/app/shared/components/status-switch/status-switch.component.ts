import { booleanAttribute, Component, input, output, signal } from '@angular/core';
import { IconStatusComponent } from '@shared/components/icons/icon-status/icon-status.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'actee-status-switch',
  imports: [IconComponent, IconStatusComponent],
  templateUrl: './status-switch.component.html',
  styleUrl: './status-switch.component.less',
  host: {
    '[class.verified]': 'verified()',
    '[class.inactive]': 'inactive()',
    '[class.brouillon]': '!verified()',
    '[class.hovered-brouillon]': 'hovered() === "brouillon"',
    '[class.hovered-verified]': 'hovered() === "verified"',
  },
})
export class StatusSwitchComponent {
  public readonly verified = input(false, { transform: booleanAttribute });
  public readonly inactive = input(false, { transform: booleanAttribute });
  public readonly statusChange = output<boolean>();
  protected readonly hovered = signal<'brouillon' | 'verified' | null>(null);

  onToggleStatus(): void {
    const status = this.verified();
    this.statusChange.emit(!status);
  }

  changeHoverStatus(status: 'brouillon' | 'verified' | null): void {
    this.hovered.set(status);
  }
}
