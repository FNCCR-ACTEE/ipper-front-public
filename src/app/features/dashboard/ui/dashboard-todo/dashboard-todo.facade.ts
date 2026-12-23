import { inject, Injectable } from '@angular/core';
import { DashboardTodoStore } from '@features/dashboard/ui/dashboard-todo/dashboard-todo.store';
import { FavoriteOpSelectionStore } from '@features/favorite-op-selection/favorite-op-selection.store';

@Injectable({ providedIn: 'root' })
export class DashboardTodoFacade {
  private readonly _favoriteOpSelectionStore = inject(FavoriteOpSelectionStore);
  private readonly _dashboardTodoStore = inject(DashboardTodoStore);
  public todoList = this._dashboardTodoStore.todoList;
  public hasTodo = this._dashboardTodoStore.hasTodo;

  openFavoriteSelection(): void {
    this._favoriteOpSelectionStore.toggleOpFavoriteSelection('left');
  }
}
