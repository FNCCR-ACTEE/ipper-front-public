import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AdminUtilisateursComponent } from '@features/admin-utilisateurs/ui/admin-utilisateurs.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';

@Component({
  selector: 'ipper-admin-users-page',
  imports: [PageHeaderComponent, AdminUtilisateursComponent, RouterOutlet],
  templateUrl: './admin-users.page.html',
  styleUrl: './admin-users.page.less',
})
export class AdminUsersPage {}
