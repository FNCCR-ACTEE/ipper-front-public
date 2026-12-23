import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AdminSidebarComponent } from '@features/admin-sidebar/ui/admin-sidebar.component';
import { AdminSidebarStore } from '@features/admin-sidebar/admin-sidebar.store';

@Component({
  selector: 'ipper-admin',
  imports: [RouterOutlet, AdminSidebarComponent],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.less',
})
export class AdminComponent {
  private readonly _adminSidebarStore = inject(AdminSidebarStore);
  protected readonly sidebarMinimized = this._adminSidebarStore.minimized;
}
