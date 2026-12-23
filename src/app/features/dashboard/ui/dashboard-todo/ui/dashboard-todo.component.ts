import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Component, inject } from '@angular/core';
import { DashboardTodoFacade } from '@features/dashboard/ui/dashboard-todo/dashboard-todo.facade';

@Component({
  selector: 'ipper-dashboard-todo',
  imports: [IconComponent, ButtonComponent],
  templateUrl: './dashboard-todo.component.html',
  styleUrl: './dashboard-todo.component.less',
})
export class DashboardTodoComponent {
  private readonly _facade = inject(DashboardTodoFacade);
  protected readonly todoList = this._facade.todoList;
  protected readonly hasTodo = this._facade.hasTodo;

  public openFavoriteSelection(): void {
    this._facade.openFavoriteSelection();
  }
}
