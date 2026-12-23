import { Component } from '@angular/core';
import { AdminTasksComponent } from '@features/admin-tasks/ui/admin-tasks.component';

/**
 * Page des tâches administratives.
 *
 * Permet de déclencher et de suivre les tâches d'administration
 * (recalcul des sites, etc.).
 */
@Component({
  selector: 'ipper-admin-tasks-page',
  imports: [AdminTasksComponent],
  templateUrl: './admin-tasks.page.html',
  styleUrl: './admin-tasks.page.less',
})
export class AdminTasksPage {}
