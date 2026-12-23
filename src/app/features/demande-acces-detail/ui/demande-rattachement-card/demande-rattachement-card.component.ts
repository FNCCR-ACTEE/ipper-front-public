import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { UserRole } from '@domains/authentication/authentication.models';
import { UserRightsTableComponent } from '@shared/components/user-rights-table/user-rights-table.component';
import { UserRoleOption } from '@shared/models/user-details.model';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { DemandeRattachementView } from '../../demande-acces-detail.model';

@Component({
  selector: 'ipper-demande-rattachement-card',
  imports: [
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    LinkComponent,
    SelectInputComponent,
    UserRightsTableComponent,
    SirenPipe,
  ],
  templateUrl: './demande-rattachement-card.component.html',
  styleUrl: './demande-rattachement-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemandeRattachementCardComponent {
  readonly demande = input.required<DemandeRattachementView>();
  readonly roleOptions = input<UserRoleOption[]>([]);
  readonly roleChange = output<UserRole>();
  readonly validate = output<void>();
  readonly refuse = output<void>();

  protected readonly roleInputId = computed(() => `demande-${this.demande().id}-role`);

  protected readonly selectedRoleOption = computed(
    () =>
      this.roleOptions().find((option) => option.value === this.demande().selectedRole) ??
      null,
  );

  protected onRoleChange(role: string | number | null | undefined): void {
    if (role !== null && role !== undefined) {
      this.roleChange.emit(role as UserRole);
    }
  }
}
