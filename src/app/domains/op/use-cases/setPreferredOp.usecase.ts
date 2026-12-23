import { inject, Injectable } from '@angular/core';
import { OpStore } from '../op.store';

@Injectable({
  providedIn: 'root',
})
export class SetPreferredOpUseCase {
  private _opStore = inject(OpStore);

  execute(opId?: string): void {
    if (this._opExists(opId)) {
      this._opStore.setSelectedOp(opId);
      window.localStorage.setItem('preferredOp', opId);
      return;
    }

    const selectedOp = window.localStorage.getItem('preferredOp');
    if (this._opExists(selectedOp)) {
      this._opStore.setSelectedOp(selectedOp);
      return;
    }

    const opParent = this._opStore.opParent();
    if (opParent !== null && opParent !== undefined) {
      this._opStore.setSelectedOp(opParent.id);
      window.localStorage.setItem('preferredOp', opParent.id);
    }
  }

  private _opExists(opId: string | null | undefined): opId is string {
    if (opId === null || opId === undefined) return false;
    return this._opStore.opListEntityMap()[opId] !== undefined;
  }
}
