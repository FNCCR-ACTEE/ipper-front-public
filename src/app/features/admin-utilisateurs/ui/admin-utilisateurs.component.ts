import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AdminUtilisateursToolbarComponent } from '@features/admin-utilisateurs/ui/admin-utilisateurs-toolbar/admin-utilisateurs-toolbar.component';
import { AdminUtilisateursFacade } from '../admin-utilisateurs.facade';
import { AdminUtilisateursStore } from '../admin-utilisateurs.store';
import { AdminUtilisateursTableComponent } from './admin-utilisateurs-table/admin-utilisateurs-table.component';

@Component({
  selector: 'ipper-admin-utilisateurs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [AdminUtilisateursStore, AdminUtilisateursFacade],
  imports: [AdminUtilisateursTableComponent, AdminUtilisateursToolbarComponent],
  templateUrl: './admin-utilisateurs.component.html',
  styleUrl: './admin-utilisateurs.component.less',
})
export class AdminUtilisateursComponent {}
