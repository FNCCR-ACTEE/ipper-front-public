import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  viewChildren,
} from '@angular/core';
import { ManageFilterViewsFacade } from '@features/manage-filter-views/manage-filter-views.facade';
import { ManageFilterViewsRow } from '@features/manage-filter-views/manage-filter-views.models';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

@Component({
  selector: 'ipper-manage-filter-views-modal',
  templateUrl: './manage-filter-views-modal.component.html',
  styleUrl: './manage-filter-views-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    ButtonDirective,
    CheckboxComponent,
    IconComponent,
    TooltipDirective,
  ],
})
export class ManageFilterViewsModalComponent {
  private readonly _facade = inject(ManageFilterViewsFacade);
  private readonly _announcer = inject(LiveAnnouncer);
  private readonly _injector = inject(Injector);
  private readonly _handles = viewChildren<ElementRef<HTMLButtonElement>>('handle');

  protected readonly rows = this._facade.rows;

  protected drop(event: CdkDragDrop<ManageFilterViewsRow[]>): void {
    this._facade.move(event.previousIndex, event.currentIndex);
  }

  protected moveWithKeyboard(event: Event, index: number, offset: -1 | 1): void {
    event.preventDefault();
    const row = this.rows()[index];
    const target = index + offset;
    if (!row || target < 0 || target >= this.rows().length) return;
    this._facade.move(index, target);
    void this._announcer.announce(
      `${row.name} déplacée en position ${target + 1} sur ${this.rows().length}`,
    );
    afterNextRender(() => this._handles()[target]?.nativeElement.focus(), {
      injector: this._injector,
    });
  }

  protected setDisplayed(id: string, displayed: boolean): void {
    this._facade.setDisplayed(id, displayed);
  }

  protected rename(id: string): void {
    this._facade.rename(id);
  }

  protected duplicate(id: string): void {
    this._facade.duplicate(id);
  }

  protected delete(id: string): void {
    this._facade.delete(id);
  }

  protected cancel(): void {
    this._facade.cancel();
  }

  protected confirm(): void {
    this._facade.confirm();
  }
}
