import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { DatePipe, LowerCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AdminUtilisateursFacade } from '@features/admin-utilisateurs/admin-utilisateurs.facade';
import { OVERFLOW_BADGE_COLOR } from '@features/admin-utilisateurs/admin-utilisateurs.model';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { SirenPipe } from '@shared/pipes/siren.pipe';

@Component({
  selector: 'ipper-admin-utilisateurs-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActeeDataTableComponent,
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    LinkComponent,
    TooltipDirective,
    CheckOverflowDirective,
    DatePipe,
    LowerCasePipe,
    SirenPipe,
  ],
  templateUrl: './admin-utilisateurs-table.component.html',
  styleUrl: './admin-utilisateurs-table.component.less',
})
export class AdminUtilisateursTableComponent {
  private readonly _facade = inject(AdminUtilisateursFacade);

  protected readonly usersDataTable = this._facade.usersDataTable;
  protected readonly usersLength = this._facade.usersLength;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortTogglesActive = this._facade.sortTogglesActive;

  protected readonly overflowBadgeColor = OVERFLOW_BADGE_COLOR;

  protected readonly displayedColumns: ActeeDataTableHeaderConfiguration[] = [
    { title: 'Dernier accès' },
    { title: 'Nom et prénom' },
    { title: 'Collectivité.s de rattachement' },
    { title: 'Adresse mail' },
    { title: 'Rôle.s' },
    { title: 'SIREN ProConnect' },
    { title: 'Privé / Public' },
    { title: 'CGU acceptées' },
    { title: 'Connexions' },
    { title: '' },
  ];

  protected onUpdateSorting(event: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    this._facade.setSimpleSorting(event);
  }

  protected onEdit(userId: string): void {
    this._facade.editUser(userId);
  }
}
