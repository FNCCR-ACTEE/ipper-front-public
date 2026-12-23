import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  untracked,
} from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import {
  AdresseFieldAppearance,
  AdresseSuggestionSelectComponent,
} from '@shared/components/adresse-suggestion-select/adresse-suggestion-select.component';
import { AdresseSelection } from '@features/identite-site/models/identite-site-form.model';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import {
  CellKey,
  SiteTableEditRow,
} from '@features/site-table/edit/site-table-edit.model';
import { EditCellControlDirective } from '../edit-cell/edit-cell-control.directive';
import { EditCellComponent } from '../edit-cell/edit-cell.component';

const MISSING_ADRESSE_LABEL = 'Manquante';
const ADRESSE_LIST_MIN_WIDTH = 'calc(var(--size-384) + var(--size-48))';

@Component({
  selector: 'ipper-adresse-edit-cell',
  imports: [
    AdresseSuggestionSelectComponent,
    EditCellComponent,
    EditCellControlDirective,
    FormField,
  ],
  templateUrl: './adresse-edit-cell.component.html',
  styleUrl: './adresse-edit-cell.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdresseEditCellComponent {
  private readonly _facade = inject(SiteTableEditFacade);
  private readonly _element = inject(ElementRef<HTMLElement>);
  private _attemptedKey: string | null = null;

  readonly cellKey = input.required<CellKey>();
  readonly field = input.required<FieldTree<AdresseSelection | null>>();
  readonly row = input.required<SiteTableEditRow>();

  protected readonly placeholder = computed(() =>
    this.row().adresseManquante ? MISSING_ADRESSE_LABEL : '',
  );
  protected readonly appearance = computed<AdresseFieldAppearance>(() => ({
    label: 'rue',
    fallback: this.row().adresse,
    listMinWidth: ADRESSE_LIST_MIN_WIDTH,
  }));
  private readonly _isActive = computed(
    () => this._facade.adresseRowId() === this.row().id,
  );
  protected readonly options = computed(() =>
    this._isActive() ? this._facade.adresseOptions() : [],
  );
  protected readonly suggestionsEmpty = computed(
    () => this._isActive() && this._facade.adresseSuggestionsEmpty(),
  );

  constructor() {
    effect(() => {
      const state = this.field()();
      if (!state.dirty() || state.pending() || state.submitting()) return;
      const key = adresseSelectionKey(state.value());
      if (key === this._attemptedKey) return;
      this._attemptedKey = key;
      untracked(() => void this._facade.saveCell(this.cellKey()));
    });
  }

  protected activate(): void {
    this._facade.activateAdresseRow(this.row().id);
  }

  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this._element.nativeElement.contains(next)) return;
    if (
      next instanceof Element &&
      next.closest('.actee-select-input__dropdown, .cdk-overlay-pane')
    ) {
      return;
    }
    void this._facade.onCellFocusOut(this.cellKey());
  }
}

function adresseSelectionKey(value: AdresseSelection | null): string {
  return value ? `${value.source}:${value.valeur}` : '';
}
