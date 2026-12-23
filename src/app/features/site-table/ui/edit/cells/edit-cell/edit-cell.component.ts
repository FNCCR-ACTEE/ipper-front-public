import { LiveAnnouncer } from '@angular/cdk/a11y';
import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { AnchoredPopoverComponent } from '@shared/components/anchored-popover/anchored-popover.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import { CellKey } from '@features/site-table/edit/site-table-edit.model';
import { EDIT_CELL, EditCellControlDirective } from './edit-cell-control.directive';

export const ERROR_BUBBLE_OPEN_DELAY_MS = 400;

@Component({
  selector: 'ipper-edit-cell',
  exportAs: 'ipperEditCell',
  imports: [AnchoredPopoverComponent, IconComponent],
  templateUrl: './edit-cell.component.html',
  styleUrl: './edit-cell.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: EDIT_CELL, useExisting: EditCellComponent }],
})
export class EditCellComponent {
  private readonly _facade = inject(SiteTableEditFacade);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _document = inject(DOCUMENT);
  private readonly _liveAnnouncer = inject(LiveAnnouncer);
  private readonly _control = contentChild.required(EditCellControlDirective);

  readonly cellKey = input.required<CellKey>();
  readonly field = input.required<FieldTree<unknown>>();
  readonly bubble = viewChild(AnchoredPopoverComponent);
  readonly showError = computed(() => {
    const field = this.field()();
    return !field.pending() && (field.dirty() || field.touched()) && field.invalid();
  });

  readonly info = computed(() =>
    this.showError() ? undefined : this._facade.cellInfo(this.cellKey()),
  );

  protected readonly openDelay = ERROR_BUBBLE_OPEN_DELAY_MS;
  protected readonly modalOpen = this._facade.isCellErrorModalOpen;
  private readonly _message = computed(() => {
    const info = this.info();
    return info
      ? `${info.title} ${info.detail}`
      : (this.field()().errors()[0]?.message ?? '');
  });

  constructor() {
    afterRenderEffect({
      write: () => {
        const request = this._facade.focusRequest();
        const { rowId, field } = this.cellKey();
        if (request?.rowId === rowId && request.field === field) {
          untracked(() => this._facade.consumeFocusRequest());
          this._control().focus();
        }
      },
    });
    // Le service refuse de libérer le formulaire si une saisie ou une sauvegarde est en cours.
    this._destroyRef.onDestroy(() => {
      this._facade.releaseRow(untracked(this.cellKey).rowId);
    });
    effect(() => {
      if (this.bubble()?.isOpen()) {
        const message = untracked(this._message);
        untracked(() => void this._liveAnnouncer.announce(message, 'polite'));
      }
    });
  }

  async commit(): Promise<void> {
    await this._facade.saveCell(this.cellKey());
    if (this._document.activeElement === this._document.body) {
      this._control().focus();
    }
  }

  cancel(event: KeyboardEvent): void {
    if (this.field()().dirty()) {
      event.stopPropagation();
    }
    this._facade.revertCell(this.cellKey());
  }

  leave(): void {
    if (this._document.hasFocus()) {
      void this._facade.onCellFocusOut(this.cellKey());
    }
  }
}
